import { Prisma } from '@prisma/client';
import { z } from 'zod';
import type { Tx } from '../../shared/db/prisma';
import { lockRow, withTx } from '../../shared/db/tx';
import { skipTake, toPage } from '../../shared/http/pagination';
import { sysErrors } from '../../shared/http/sys.errors';
import { invalidate } from '../../shared/redis/cache';
import { vnDate } from '../../shared/time/vn';
import * as media from '../media';
import { generateBatchCode } from './batch.code';
import { batchErrors } from './batch.errors';
import { toMilestone, toMyBatchDetail, toMyBatchListItem } from './batch.mapper';
import * as repository from './batch.repository';
import {
  batchPageSize,
  type BatchInput,
  type BatchListQuery,
  type BatchUpdateInput,
  type MilestoneInput,
} from './batch.schemas';

interface ArtisanShowroom {
  showroomId: string;
  artisanId: string;
}

type LockedBatch = NonNullable<Awaited<ReturnType<typeof repository.findBatchForWrite>>>;

const maxImages = 10;
const stageIdSchema = z.guid();

function notFound() {
  return batchErrors.create('ERR-BATCH-09');
}

function requireInProduction(batch: LockedBatch): void {
  if (batch.status !== 'IN_PRODUCTION') throw batchErrors.create('ERR-BATCH-06');
}

const calendarDate = (date: string): Date => new Date(`${date}T00:00:00.000Z`);

export function checkNotFuture(date: string, code: 'ERR-BATCH-02' | 'ERR-BATCH-04'): void {
  if (date > vnDate()) throw batchErrors.create(code);
}

export async function resolveStage(
  tx: Tx,
  { stageId, stageName }: Pick<MilestoneInput, 'stageId' | 'stageName'>,
): Promise<{ stageId: string | null; stageName: string }> {
  if (stageName !== undefined) {
    if (stageName.length >= 2 && stageName.length <= 60) return { stageId: null, stageName };
  } else if (stageId !== undefined && stageIdSchema.safeParse(stageId).success) {
    const stage = await repository.findStage(tx, stageId);
    if (stage) return { stageId: stage.id, stageName: stage.name };
  }
  throw batchErrors.create('ERR-BATCH-05');
}

async function milestoneData(tx: Tx, input: MilestoneInput) {
  if (input.images.length === 0) throw batchErrors.create('ERR-BATCH-03');
  if (
    input.images.length > maxImages ||
    input.description.length < 10 ||
    input.description.length > 1000
  ) {
    throw batchErrors.create('ERR-BATCH-05');
  }
  checkNotFuture(input.performedDate, 'ERR-BATCH-04');
  const stage = await resolveStage(tx, input);
  return {
    ...stage,
    performedDate: calendarDate(input.performedDate),
    description: input.description,
  };
}

function recentBatchCacheKeys(productId: string, showroomSlug: string | null): string[] {
  return [
    `cache:product:${productId}`,
    ...(showroomSlug ? [`cache:showroom:${showroomSlug}`] : []),
  ];
}

async function withLockedBatch<T>(
  showroomId: string,
  id: string,
  write: (tx: Tx, batch: LockedBatch) => Promise<T>,
  { changesRecentBatches = false } = {},
): Promise<T> {
  const { keys, result } = await withTx(async (tx) => {
    if (!(await lockRow(tx, 'Batch', id))) throw notFound();
    const batch = await repository.findBatchForWrite(tx, id, showroomId);
    if (!batch) throw notFound();
    const keys = [`cache:trace:${batch.code}`];
    if (changesRecentBatches) {
      const { productId, showroom } = await tx.batch.findUniqueOrThrow({
        where: { id: batch.id },
        select: { productId: true, showroom: { select: { slug: true } } },
      });
      keys.push(...recentBatchCacheKeys(productId, showroom.slug));
    }
    return { keys, result: await write(tx, batch) };
  });
  await invalidate(...keys);
  return result;
}

async function readMilestoneImages(tx: Tx, ids: string[]) {
  const images = new Map(ids.map((id): [string, media.ImageRef[]] => [id, []]));
  if (ids.length > 0) {
    for (const { ownerId, alt, media: asset } of await repository.findMilestoneImages(tx, ids)) {
      images.get(ownerId)?.push(media.toImageRef({ ...asset, alt }));
    }
  }
  return images;
}

async function readDetail({ showroomId, artisanId }: ArtisanShowroom, id: string, tx?: Tx) {
  const row = await repository.findBatchDetail(id, showroomId, artisanId, tx);
  if (!row) throw notFound();
  const ids = row.milestones.map(({ id }) => id);
  // Phản hồi ghi đọc lại ảnh trong transaction để dùng đúng thứ tự vừa lưu.
  const images = tx ? await readMilestoneImages(tx, ids) : await media.listFor('MILESTONE', ids);
  return toMyBatchDetail(row, images);
}

function isCodeCollision(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
    return false;
  }
  const target = error.meta?.target;
  return target === 'Batch_code_key' || (Array.isArray(target) && target.includes('code'));
}

export async function createBatch(artisan: ArtisanShowroom, input: BatchInput) {
  const { productId, startDate, ...data } = input;
  for (let retries = 0; ; retries++) {
    try {
      const { result, keys } = await withTx(async (tx) => {
        const product = await repository.findEligibleProduct(tx, productId, artisan.showroomId);
        if (!product) throw batchErrors.create('ERR-BATCH-11');
        checkNotFuture(startDate, 'ERR-BATCH-02');
        const batch = await repository.createBatch(tx, {
          ...data,
          showroomId: product.showroomId,
          productId: product.id,
          code: generateBatchCode(),
          startDate: calendarDate(startDate),
          status: 'IN_PRODUCTION',
        });
        const { slug } = await tx.showroom.findUniqueOrThrow({
          where: { id: product.showroomId },
          select: { slug: true },
        });
        return {
          result: await readDetail(artisan, batch.id, tx),
          keys: recentBatchCacheKeys(product.id, slug),
        };
      });
      await invalidate(`cache:trace:${result.code}`, ...keys);
      return result;
    } catch (error) {
      // PostgreSQL hủy transaction khi mã bị trùng; lần thử sau dùng transaction mới.
      if (!isCodeCollision(error) || retries >= 5) throw error;
    }
  }
}

export async function listMyBatches(showroomId: string, { page, ...filters }: BatchListQuery) {
  const { rows, total } = await repository.listBatches(
    { showroomId, ...filters },
    skipTake(page, batchPageSize),
  );
  return toPage(rows.map(toMyBatchListItem), total, page, batchPageSize);
}

export function getMyBatch(artisan: ArtisanShowroom, id: string) {
  return readDetail(artisan, id);
}

export function updateBatch(
  artisan: ArtisanShowroom,
  id: string,
  { version, startDate, ...data }: BatchUpdateInput,
) {
  return withLockedBatch(artisan.showroomId, id, async (tx, batch) => {
    requireInProduction(batch);
    if (batch.version !== version) throw sysErrors.create('ERR-SYS-04');
    if (startDate !== undefined) checkNotFuture(startDate, 'ERR-BATCH-02');
    await repository.updateBatch(tx, batch.id, {
      ...data,
      ...(startDate === undefined ? {} : { startDate: calendarDate(startDate) }),
      version: { increment: 1 },
    });
    return readDetail(artisan, batch.id, tx);
  });
}

export function deleteBatch(showroomId: string, id: string) {
  return withLockedBatch(
    showroomId,
    id,
    async (tx, batch) => {
      if (batch.status !== 'IN_PRODUCTION' || batch._count.milestones || batch._count.allotments) {
        throw batchErrors.create('ERR-BATCH-08');
      }
      await repository.deleteBatch(tx, batch.id);
    },
    { changesRecentBatches: true },
  );
}

async function saveMilestone(
  tx: Tx,
  batch: LockedBatch,
  uploaderId: string,
  input: MilestoneInput,
  milestoneId?: string,
) {
  requireInProduction(batch);
  const data = await milestoneData(tx, input);
  const milestone = milestoneId
    ? await repository.updateMilestone(tx, milestoneId, data)
    : await repository.createMilestone(tx, { ...data, batchId: batch.id });
  await media.attach(tx, 'MILESTONE', milestone.id, input.images, {
    context: 'MILESTONE',
    uploaderId,
    max: maxImages,
  });
  const images = await readMilestoneImages(tx, [milestone.id]);
  return toMilestone(milestone, images.get(milestone.id) ?? []);
}

export function addBatchMilestone(artisan: ArtisanShowroom, id: string, input: MilestoneInput) {
  return withLockedBatch(artisan.showroomId, id, (tx, batch) =>
    saveMilestone(tx, batch, artisan.artisanId, input),
  );
}

export function updateBatchMilestone(
  artisan: ArtisanShowroom,
  id: string,
  milestoneId: string,
  input: MilestoneInput,
) {
  return withLockedBatch(artisan.showroomId, id, async (tx, batch) => {
    const milestone = await repository.findMilestone(tx, milestoneId, batch.id);
    if (!milestone) throw notFound();
    return saveMilestone(tx, batch, artisan.artisanId, input, milestone.id);
  });
}

export function deleteBatchMilestone(showroomId: string, id: string, milestoneId: string) {
  return withLockedBatch(showroomId, id, async (tx, batch) => {
    const milestone = await repository.findMilestone(tx, milestoneId, batch.id);
    if (!milestone) throw notFound();
    requireInProduction(batch);
    await media.detachAll(tx, 'MILESTONE', milestone.id);
    await repository.deleteMilestone(tx, milestone.id);
  });
}

export function completeBatch(artisan: ArtisanShowroom, id: string) {
  return withLockedBatch(
    artisan.showroomId,
    id,
    async (tx, batch) => {
      requireInProduction(batch);
      if (batch._count.milestones === 0) throw batchErrors.create('ERR-BATCH-07');
      await repository.updateBatch(tx, batch.id, {
        status: 'COMPLETED',
        completedDate: calendarDate(vnDate()),
        version: { increment: 1 },
      });
      return readDetail(artisan, batch.id, tx);
    },
    { changesRecentBatches: true },
  );
}
