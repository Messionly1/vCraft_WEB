import { randomBytes, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import request, { type Test } from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import type { Schema } from '../../contract';
import { prisma } from '../../shared/db/prisma';
import * as transactions from '../../shared/db/tx';
import { redis } from '../../shared/redis/client';

const app = createApp();
const path = '/api/v1/me/batches';
const startDate = '2024-01-01';
let dbUp = false;
let categoryId: string | undefined;
let ownerId: string | undefined;
let productId: string;
let token: string;

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  if (!dbUp) return;

  const { id } = await prisma.category.create({
    data: { name: `Batch race ${randomUUID()}`, sortOrder: 999 },
  });
  categoryId = id;
  const owner = await prisma.user.create({
    data: {
      role: 'ARTISAN',
      email: `${randomUUID()}@example.test`,
      displayName: 'Batch race',
      passwordHash: 'unused',
      sessions: {
        create: {
          tokenHash: randomBytes(32).toString('hex'),
          expiresAt: new Date(Date.now() + 3600_000),
        },
      },
      artisanProfile: {
        create: {
          status: 'APPROVED',
          ownerName: 'Batch race',
          nationalId: '000000000001',
          phone: '0900000000',
          workshopAddress: 'Chàng Sơn',
        },
      },
      showroom: {
        create: {
          name: 'Batch race showroom',
          contactPhone: '0900000000',
          products: {
            create: {
              categoryId: id,
              name: 'Quạt giấy',
              nameNormalized: 'quat giay',
              referencePrice: 35000,
              status: 'PUBLIC',
            },
          },
        },
      },
    },
    include: { sessions: true, showroom: { include: { products: true } } },
  });
  ownerId = owner.id;
  productId = owner.showroom!.products[0]!.id;
  token = jwt.sign(
    { sub: owner.id, sid: owner.sessions[0]!.id, role: owner.role },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' },
  );
});

beforeEach(({ skip }) => {
  if (!dbUp) skip('PostgreSQL is unavailable');
});

// 3 nhánh × 20 vòng gửi hàng trăm request từ cùng một IP. Xóa bộ đếm rate-limit chung (600 / phút / IP)
// sau mỗi vòng để không làm file test khác chạy song song nhận 429.
afterEach(async () => {
  const keys = await redis.keys('rl:api:ip:*').catch(() => []);
  if (keys.length) await redis.del(...keys).catch(() => undefined);
});

afterAll(async () => {
  try {
    if (ownerId) {
      const showroom = { ownerId };
      await prisma.mediaAsset.deleteMany({ where: { uploaderId: ownerId } });
      await prisma.batchMilestone.deleteMany({ where: { batch: { showroom } } });
      await prisma.batch.deleteMany({ where: { showroom } });
      await prisma.product.deleteMany({ where: { showroom } });
      await prisma.showroom.deleteMany({ where: showroom });
      await prisma.user.delete({ where: { id: ownerId } });
    }
    if (categoryId) await prisma.category.delete({ where: { id: categoryId } });
  } finally {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  }
});

function authorized(test: Test) {
  return test.auth(token, { type: 'bearer' });
}

async function evidence() {
  const { id } = await prisma.mediaAsset.create({
    data: {
      uploaderId: ownerId!,
      context: 'MILESTONE',
      visibility: 'PUBLIC',
      originalName: 'fan.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 100,
      storageKey: `2026/11/${randomUUID()}`,
    },
  });
  return id;
}

function milestoneInput(mediaId: string, performedDate = startDate) {
  return {
    stageName: 'Chẻ nan',
    description: 'Chuẩn bị nan quạt',
    performedDate,
    images: [{ mediaId }],
  };
}

async function raceFixture() {
  const batch = (
    await authorized(request(app).post(path))
      .send({ productId, quantity: 200, startDate })
      .expect(201)
  ).body as Schema<'MyBatchDetail'>;
  const batchPath = `${path}/${batch.id}`;
  const milestonesPath = `${batchPath}/milestones`;
  const mediaId = await evidence();
  const initial = (
    await authorized(request(app).post(milestonesPath)).send(milestoneInput(mediaId)).expect(201)
  ).body as Schema<'Milestone'>;
  return {
    batch,
    initial,
    mediaId,
    milestonesPath,
    milestonePath: `${milestonesPath}/${initial.id}`,
    complete: () => authorized(request(app).post(`${batchPath}/complete`)),
  };
}

async function race(round: number, complete: Test, milestoneWrite: Test) {
  const completionFirst = round % 2 === 1;
  const [first, second] = completionFirst ? [complete, milestoneWrite] : [milestoneWrite, complete];
  let startSecond!: () => void;
  const firstLocked = new Promise<void>((resolve) => {
    startSecond = resolve;
  });
  let releaseFirst!: () => void;
  const secondStarted = new Promise<void>((resolve) => {
    releaseFirst = resolve;
  });

  // Hai request chạy trên khóa thật của DB: request đầu giữ khóa, request sau gọi khóa trong lúc đó nên bị chặn thật
  const { lockRow } = transactions;
  const lock = vi
    .spyOn(transactions, 'lockRow')
    .mockImplementationOnce(async (...args) => {
      const locked = await lockRow(...args);
      startSecond();
      await secondStarted;
      return locked;
    })
    .mockImplementationOnce((...args) => {
      const pending = lockRow(...args);
      releaseFirst();
      return pending;
    });
  try {
    const [leading, trailing] = await Promise.allSettled([
      Promise.resolve(first).finally(startSecond),
      firstLocked.then(() => second).finally(releaseFirst),
    ]);
    if (leading.status === 'rejected') throw leading.reason;
    if (trailing.status === 'rejected') throw trailing.reason;
    return completionFirst
      ? ([leading.value, trailing.value] as const)
      : ([trailing.value, leading.value] as const);
  } finally {
    lock.mockRestore();
  }
}

function batchState(id: string) {
  return prisma.batch.findUniqueOrThrow({
    where: { id },
    include: { milestones: { orderBy: { performedDate: 'asc' } } },
  });
}

function mediaState(id: string) {
  return prisma.mediaAsset.findUniqueOrThrow({
    where: { id },
    include: { attachments: { orderBy: { position: 'asc' } } },
  });
}

describe('Batch conflict pair 12', () => {
  const rounds = Array.from({ length: 20 }, (_, index) => index + 1);
  const outcomes = {
    addition: { milestoneFirst: 0, completionFirst: 0 },
    edit: { milestoneFirst: 0, completionFirst: 0 },
    deletion: { milestoneFirst: 0, completionFirst: 0 },
  };

  afterAll(() => {
    if (!dbUp) return;
    for (const [operation, { milestoneFirst, completionFirst }] of Object.entries(outcomes)) {
      expect(milestoneFirst, `${operation}: milestone write took effect first`).toBeGreaterThan(0);
      expect(completionFirst, `${operation}: completion took effect first`).toBeGreaterThan(0);
    }
  });

  it.each(rounds)('serializes completion and addition in round %i', async (round) => {
    const { batch, initial, milestonesPath, complete } = await raceFixture();
    const mediaId = await evidence();
    const before = await batchState(batch.id);
    const mediaBefore = await mediaState(mediaId);
    const [closed, added] = await race(
      round,
      complete(),
      authorized(request(app).post(milestonesPath)).send(milestoneInput(mediaId, '2024-01-02')),
    );
    expect(closed.status).toBe(200);
    expect(closed.body.status).toBe('COMPLETED');
    const final = await batchState(batch.id);
    expect(final).toMatchObject({
      status: 'COMPLETED',
      completedDate: new Date(`${closed.body.completedDate}T00:00:00Z`),
    });

    if (added.status === 201) {
      // Ảnh chụp trong phản hồi hoàn thành phải chứa mốc vừa thêm.
      expect(closed.body.milestones).toEqual([initial, added.body]);
      expect(final.milestones).toMatchObject([
        before.milestones[0]!,
        { id: added.body.id, batchId: batch.id },
      ]);
      expect((await mediaState(mediaId)).attachments).toMatchObject([
        { ownerId: added.body.id, ownerType: 'MILESTONE' },
      ]);
      outcomes.addition.milestoneFirst++;
    } else {
      expect(added.status).toBe(409);
      expect(added.body.code).toBe('ERR-BATCH-06');
      expect(closed.body.milestones).toEqual([initial]);
      expect(final.milestones).toEqual(before.milestones);
      expect(await mediaState(mediaId)).toEqual(mediaBefore);
      outcomes.addition.completionFirst++;
    }
  });

  it.each(rounds)(
    'serializes completion and an edit to an existing milestone in round %i',
    async (round) => {
      const { batch, initial, mediaId, milestonePath, complete } = await raceFixture();
      const before = await batchState(batch.id);
      const mediaBefore = await mediaState(mediaId);
      const stageName = 'Nhuộm nan';
      const [closed, edited] = await race(
        round,
        complete(),
        authorized(request(app).patch(milestonePath)).send({
          ...milestoneInput(mediaId),
          stageName,
        }),
      );
      expect(closed.status).toBe(200);
      const final = await batchState(batch.id);
      expect(final.status).toBe('COMPLETED');

      if (edited.status === 200) {
        expect(edited.body).toMatchObject({ id: initial.id, stageName });
        expect(closed.body.milestones).toEqual([edited.body]);
        expect(final.milestones).toMatchObject([{ id: initial.id, stageName }]);
        outcomes.edit.milestoneFirst++;
      } else {
        expect(edited.status).toBe(409);
        expect(edited.body.code).toBe('ERR-BATCH-06');
        expect(closed.body.milestones).toEqual([initial]);
        expect(final.milestones).toEqual(before.milestones);
        expect(await mediaState(mediaId)).toEqual(mediaBefore);
        outcomes.edit.completionFirst++;
      }
    },
  );

  it.each(rounds)(
    'serializes completion and deletion of the last milestone in round %i',
    async (round) => {
      const { batch, initial, mediaId, milestonePath, complete } = await raceFixture();
      const before = await batchState(batch.id);
      const mediaBefore = await mediaState(mediaId);
      const [closed, removed] = await race(
        round,
        complete(),
        authorized(request(app).delete(milestonePath)),
      );
      const final = await batchState(batch.id);

      if (closed.status === 200) {
        expect(removed.status).toBe(409);
        expect(removed.body.code).toBe('ERR-BATCH-06');
        expect(closed.body.milestones).toEqual([initial]);
        expect(final.status).toBe('COMPLETED');
        expect(final.milestones).toEqual(before.milestones);
        expect(await mediaState(mediaId)).toEqual(mediaBefore);
        outcomes.deletion.completionFirst++;
      } else {
        expect(closed.status).toBe(409);
        expect(closed.body.code).toBe('ERR-BATCH-07');
        expect(removed.status).toBe(204);
        expect(final).toMatchObject({
          status: 'IN_PRODUCTION',
          completedDate: null,
          milestones: [],
        });
        expect((await mediaState(mediaId)).attachments).toEqual([]);
        outcomes.deletion.milestoneFirst++;
      }
    },
  );
});
