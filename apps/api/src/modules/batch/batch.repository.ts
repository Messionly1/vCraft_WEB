import { Prisma, type BatchStatus } from '@prisma/client';
import { prisma, type Tx } from '../../shared/db/prisma';

const productSelect = { id: true, name: true } as const;

export interface BatchRefRow {
  id: string;
  code: string;
  status: BatchStatus;
  productName: string;
}

export function findBatchRefs(ids: string[], db: Tx = prisma, showroomId?: string) {
  const idList = Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`));
  const owner =
    showroomId === undefined ? Prisma.empty : Prisma.sql`AND b."showroomId" = ${showroomId}::uuid`;
  return db.$queryRaw<BatchRefRow[]>`
    SELECT b.id, b.code, b.status::text AS status, p.name AS "productName"
    FROM "Batch" b JOIN "Product" p ON p.id = b."productId"
    WHERE b.id IN (${idList}) ${owner}
  `;
}

export async function findEligibleProduct(tx: Tx, id: string, showroomId: string) {
  // Giữ khóa đến khi tạo lô để sản phẩm không bị xóa giữa bước kiểm tra và bước ghi.
  const [product] = await tx.$queryRaw<{ id: string; showroomId: string }[]>`
    SELECT "id", "showroomId" FROM "Product"
    WHERE "id" = ${id}::uuid AND "showroomId" = ${showroomId}::uuid
      AND "status" IN ('PUBLIC', 'HIDDEN')
    FOR KEY SHARE
  `;
  return product;
}

export function findBatchForWrite(tx: Tx, id: string, showroomId: string) {
  return tx.batch.findFirst({
    where: { id, showroomId },
    select: {
      id: true,
      code: true,
      version: true,
      status: true,
      _count: { select: { milestones: true, allotments: true } },
    },
  });
}

export function createBatch(tx: Tx, data: Prisma.BatchUncheckedCreateInput) {
  return tx.batch.create({ data, select: { id: true } });
}

export function updateBatch(tx: Tx, id: string, data: Prisma.BatchUpdateInput) {
  return tx.batch.update({ where: { id }, data });
}

export function deleteBatch(tx: Tx, id: string) {
  return tx.batch.delete({ where: { id } });
}

const listInclude = {
  product: { select: productSelect },
  _count: { select: { milestones: true, allotments: true } },
} as const;

export async function listBatches(
  where: { showroomId: string; productId?: string; status?: BatchStatus },
  { skip, take }: { skip: number; take: number },
) {
  const [rows, total] = await Promise.all([
    prisma.batch.findMany({
      where,
      skip,
      take,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: listInclude,
    }),
    prisma.batch.count({ where }),
  ]);
  return { rows, total };
}

export type BatchListRow = Prisma.BatchGetPayload<{ include: typeof listInclude }>;

export function findBatchDetail(
  id: string,
  showroomId: string,
  artisanId: string,
  db: Tx = prisma,
) {
  return db.batch.findFirst({
    where: { id, showroomId },
    include: {
      product: { select: productSelect },
      milestones: { orderBy: [{ performedDate: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }] },
      allotments: {
        where: { allotment: { artisanId } },
        orderBy: [{ linkedAt: 'asc' }, { allotmentId: 'asc' }],
        select: {
          allotmentId: true,
          allotment: { select: { status: true, quoteRequest: { select: { title: true } } } },
        },
      },
    },
  });
}

export type BatchDetailRow = NonNullable<Awaited<ReturnType<typeof findBatchDetail>>>;

export function findMilestone(tx: Tx, id: string, batchId: string) {
  return tx.batchMilestone.findFirst({ where: { id, batchId }, select: { id: true } });
}

export function findStage(tx: Tx, id: string) {
  return tx.processStage.findUnique({ where: { id }, select: { id: true, name: true } });
}

export function createMilestone(tx: Tx, data: Prisma.BatchMilestoneUncheckedCreateInput) {
  return tx.batchMilestone.create({ data });
}

export function updateMilestone(
  tx: Tx,
  id: string,
  data: Prisma.BatchMilestoneUncheckedUpdateInput,
) {
  return tx.batchMilestone.update({ where: { id }, data });
}

export function deleteMilestone(tx: Tx, id: string) {
  return tx.batchMilestone.delete({ where: { id } });
}

export function findMilestoneImages(tx: Tx, milestoneIds: string[]) {
  return tx.mediaAttachment.findMany({
    where: { ownerType: 'MILESTONE', ownerId: { in: milestoneIds }, media: { kind: 'IMAGE' } },
    orderBy: { position: 'asc' },
    select: { ownerId: true, alt: true, media: true },
  });
}
