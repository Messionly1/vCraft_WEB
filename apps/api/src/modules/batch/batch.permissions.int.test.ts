import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createProduct, describeDb, loginAs } from '../../../test';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { connectRedis, redis } from '../../shared/redis/client';
import { generateBatchCode } from './batch.code';

// Mỗi ca tạo phiên đăng nhập (bcrypt) và dữ liệu riêng; trên CI chạy song song nhiều file thì
// beforeAll có thể vượt 10 giây mặc định (#48: hook timeout ở P17).
vi.setConfig({ hookTimeout: 30_000, testTimeout: 30_000 });

const app = createApp();
const mine = '/api/v1/me/batches';
const date = '2024-01-15';
const roles = ['GUEST', 'BUYER', 'ARTISAN_UNAPPROVED', 'REJECTED', 'ADMIN', 'LOCKED'] as const;
const milestoneOperations = [
  ['post', '/:batchId/milestones'],
  ['patch', '/:batchId/milestones/:milestoneId'],
  ['delete', '/:batchId/milestones/:milestoneId'],
] as const;
const ownedOperations = [
  ['get', '/:batchId'],
  ['patch', '/:batchId'],
  ['delete', '/:batchId'],
  ...milestoneOperations,
  ['post', '/:batchId/complete'],
] as const;
const operations = [['get', ''], ['post', ''], ...ownedOperations] as const;
type BatchOperation = (typeof operations)[number];
type Session = Awaited<ReturnType<typeof loginAs>>;

async function sessionFor(role: (typeof roles)[number]) {
  if (role === 'GUEST') return undefined;
  if (role === 'REJECTED') {
    const session = await loginAs('ARTISAN_UNAPPROVED');
    await prisma.artisanProfile.update({
      where: { userId: session.user.id },
      data: { status: 'REJECTED', activeNationalId: null },
    });
    return session;
  }
  if (role === 'LOCKED') {
    const session = await loginAs('ARTISAN');
    await prisma.user.update({
      where: { id: session.user.id },
      data: { status: 'LOCKED', lockReason: 'Permission test' },
    });
    return session;
  }
  return loginAs(role);
}

async function createBatchFixture() {
  const owner = await loginAs('ARTISAN');
  const showroom = await prisma.showroom.update({
    where: { ownerId: owner.user.id },
    data: {
      status: 'PUBLISHED',
      slug: `batch-${randomUUID()}`,
      latitude: 21,
      longitude: 105,
    },
  });
  const product = await createProduct({
    showroomId: showroom.id,
    status: 'PUBLIC',
    referencePrice: 20000,
  });
  const data = {
    showroomId: showroom.id,
    productId: product.id,
    quantity: 120,
    startDate: new Date(date),
  };
  const batch = await prisma.batch.create({ data: { ...data, code: generateBatchCode() } });
  const emptyBatch = await prisma.batch.create({ data: { ...data, code: generateBatchCode() } });
  const milestone = await prisma.batchMilestone.create({
    data: {
      batchId: batch.id,
      performedDate: new Date(date),
      stageName: 'Prepare bamboo',
      description: 'Bamboo strips cut to size.',
    },
  });
  const image = await createMilestoneImage(owner.user.id);
  await prisma.mediaAttachment.create({
    data: { ownerType: 'MILESTONE', ownerId: milestone.id, mediaId: image.id },
  });
  return { owner, showroom, product, batch, emptyBatch, milestone, image };
}

function createMilestoneImage(uploaderId: string) {
  return prisma.mediaAsset.create({
    data: {
      uploaderId,
      context: 'MILESTONE',
      visibility: 'PUBLIC',
      originalName: 'milestone.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 120,
      storageKey: `2026/11/${randomUUID()}`,
    },
  });
}

type BatchFixture = Awaited<ReturnType<typeof createBatchFixture>>;

function batchRequest(
  [method, path]: readonly [BatchOperation[0], BatchOperation[1]],
  target: BatchFixture,
  session?: Session,
  {
    milestoneId = target.milestone.id,
    mediaId = target.image.id,
  }: {
    milestoneId?: string;
    mediaId?: string;
  } = {},
) {
  // Lô trống đáp ứng điều kiện xóa. Lô có mốc đáp ứng điều kiện hoàn thành.
  const batch = method === 'delete' && path === '/:batchId' ? target.emptyBatch : target.batch;
  const endpoint = mine + path.replace(':batchId', batch.id).replace(':milestoneId', milestoneId);
  const req = request(app)[method](endpoint);
  if (session) session.auth(req);

  if (method === 'post' && path === '') {
    req.send({ productId: target.product.id, quantity: 120, startDate: date });
  }
  if (method === 'patch' && path === '/:batchId') {
    req.send({ quantity: 240, version: batch.version });
  }
  if (method !== 'delete' && path.includes('/milestones')) {
    req.send({
      stageName: 'Finish bamboo ribs',
      performedDate: date,
      description: 'Bamboo ribs are ready for assembly.',
      images: [{ mediaId }],
    });
  }
  return req;
}

function batchState() {
  return Promise.all([
    prisma.batch.findMany({
      orderBy: { id: 'asc' },
      include: { milestones: { orderBy: { id: 'asc' } } },
    }),
    prisma.mediaAttachment.findMany({ where: { ownerType: 'MILESTONE' }, orderBy: { id: 'asc' } }),
    prisma.mediaAsset.findMany({ where: { context: 'MILESTONE' }, orderBy: { id: 'asc' } }),
  ]);
}

describeDb('BATCH and QR permissions', () => {
  beforeAll(connectRedis);
  afterAll(async () => {
    redis.disconnect();
    await prisma.$disconnect();
  });

  describe('P17 manage batches and milestones', () => {
    let target: BatchFixture;
    let artisan: Session;
    let artisanImageId: string;

    beforeAll(async () => {
      target = await createBatchFixture();
      artisan = await loginAs('ARTISAN');
      artisanImageId = (await createMilestoneImage(artisan.user.id)).id;
    });

    it.each(
      roles.flatMap((role) => operations.map(([method, path]) => [role, method, path] as const)),
    )('%s is denied %s /me/batches%s', async (role, method, path) => {
      const session = await sessionFor(role);
      const req = batchRequest([method, path], target, session);
      const before = method === 'get' ? undefined : await batchState();
      const res = await req.expect(role === 'GUEST' ? 401 : 403);
      expect(res.body.code).toBe(
        role === 'GUEST' ? 'ERR-AUTH-01' : role === 'LOCKED' ? 'ERR-AUTH-08' : 'ERR-AUTH-03',
      );
      if (before) expect(await batchState()).toEqual(before);
    });

    it.each(ownedOperations)(
      'returns ERR-BATCH-09 to another approved Artisan for %s /me/batches%s',
      async (method, path) => {
        const before = await batchState();
        const res = await batchRequest([method, path], target, artisan, {
          mediaId: artisanImageId,
        }).expect(404);
        expect(res.body.code).toBe('ERR-BATCH-09');
        expect(await batchState()).toEqual(before);
      },
    );

    it('returns ERR-BATCH-11 when creating a batch for another Artisan’s product', async () => {
      const before = await batchState();
      const res = await batchRequest(['post', ''], target, artisan).expect(400);
      expect(res.body.code).toBe('ERR-BATCH-11');
      expect(await batchState()).toEqual(before);
    });

    it.each(['patch', 'delete'] as const)(
      'returns ERR-BATCH-09 when using an owned batch ID to %s a foreign milestone',
      async (method) => {
        const own = await createBatchFixture();
        const before = await batchState();
        const res = await batchRequest(
          [method, '/:batchId/milestones/:milestoneId'],
          own,
          own.owner,
          {
            milestoneId: target.milestone.id,
          },
        ).expect(404);
        expect(res.body.code).toBe('ERR-BATCH-09');
        expect(await batchState()).toEqual(before);
      },
    );

    it.each(milestoneOperations)(
      'returns ERR-BATCH-06 for %s /me/batches%s after completion',
      async (method, path) => {
        const completed = await createBatchFixture();
        await prisma.batch.update({
          where: { id: completed.batch.id },
          data: { status: 'COMPLETED', completedDate: new Date(date) },
        });
        const before = await batchState();
        const res = await batchRequest([method, path], completed, completed.owner).expect(409);
        expect(res.body.code).toBe('ERR-BATCH-06');
        expect(await batchState()).toEqual(before);
      },
    );
  });

  describe('P01 public QR trace visibility', () => {
    const states = ['public', 'hidden product', 'locked owner', 'unpublished showroom'] as const;
    const viewers = ['guest', 'owner'] as const;

    it.each(states.flatMap((state) => viewers.map((viewer) => [state, viewer] as const)))(
      'serves the %s trace to the %s with the applicable public links',
      async (state, viewer) => {
        const { owner, showroom, product, batch, milestone } = await createBatchFixture();
        if (state === 'hidden product') {
          await prisma.product.update({ where: { id: product.id }, data: { status: 'HIDDEN' } });
        }
        if (state === 'locked owner') {
          await prisma.user.update({ where: { id: owner.user.id }, data: { status: 'LOCKED' } });
        }
        if (state === 'unpublished showroom') {
          await prisma.showroom.update({ where: { id: showroom.id }, data: { status: 'DRAFT' } });
        }

        const req = request(app).get(`/api/v1/trace/${batch.code}`);
        if (viewer === 'owner') owner.auth(req);

        const { body } = await req.expect(200);
        expect(body).toMatchObject({
          batch: { code: batch.code, quantity: batch.quantity },
          showroom: { name: showroom.name, isSuspended: state === 'locked owner' },
          product: { name: product.name },
          milestones: [{ id: milestone.id, stageName: milestone.stageName }],
        });
        if (state === 'public') {
          expect(body.product.id).toBe(product.id);
        } else {
          expect(body.product).not.toHaveProperty('id');
        }
        if (state === 'locked owner' || state === 'unpublished showroom') {
          for (const field of ['id', 'slug', 'latitude', 'longitude']) {
            expect(body.showroom).not.toHaveProperty(field);
          }
        } else {
          expect(body.showroom).toMatchObject({ id: showroom.id, slug: showroom.slug });
        }
      },
    );

    it.each(viewers)('returns ERR-QR-01 to the %s for a deleted batch', async (viewer) => {
      const { owner, emptyBatch } = await createBatchFixture();
      await prisma.batch.delete({ where: { id: emptyBatch.id } });

      const req = request(app).get(`/api/v1/trace/${emptyBatch.code}`);
      if (viewer === 'owner') owner.auth(req);

      const res = await req.expect(404);
      expect(res.body.code).toBe('ERR-QR-01');
    });
  });
});
