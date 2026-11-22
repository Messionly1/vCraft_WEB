import { randomInt, randomUUID } from 'node:crypto';
import type { AccountStatus, MediaContext } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { prisma, type Tx } from '../../shared/db/prisma';
import { redis } from '../../shared/redis/client';

const app = createApp();
const path = '/api/v1/trace';
const startDate = new Date('2026-11-20');

function newCode(): string {
  const alphabet = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  const group = () =>
    Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join('');
  return `CS-${group()}-${group()}`;
}

async function createImage(tx: Tx, uploaderId: string, context: MediaContext) {
  const id = randomUUID();
  return tx.mediaAsset.create({
    data: {
      id,
      uploaderId,
      context,
      visibility: 'PUBLIC',
      originalName: 'fan.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 100,
      storageKey: `test/${id}`,
    },
  });
}

async function createBatch(tx: Tx, categoryId: string, status: AccountStatus) {
  const fixtureId = randomUUID();
  const owner = await tx.user.create({
    data: {
      email: `${fixtureId}@example.test`,
      role: 'ARTISAN',
      status,
      displayName: 'Trace test',
      passwordHash: 'unused',
      artisanProfile: {
        create: {
          status: 'APPROVED',
          ownerName: 'Trace test',
          nationalId: '000000000001',
          phone: '0900000000',
          workshopAddress: 'Chang Son',
        },
      },
    },
  });
  const cover = await createImage(tx, owner.id, 'SHOWROOM');
  const showroom = await tx.showroom.create({
    data: {
      ownerId: owner.id,
      name: 'Trace test',
      contactPhone: '0900000000',
      status: 'PUBLISHED',
      slug: `trace-${fixtureId}`,
      latitude: 21.02,
      longitude: 105.58,
      coverImageId: cover.id,
      story: 'Craft story',
      certificates: {
        create: [
          { name: 'Older certificate', issuedYear: 2020 },
          { name: 'Undated certificate' },
          { name: 'Latest certificate', issuer: 'Issuer', issuedYear: 2025 },
        ],
      },
    },
  });
  const product = await tx.product.create({
    data: {
      showroomId: showroom.id,
      categoryId,
      name: 'Paper fan',
      nameNormalized: 'paper fan',
      status: 'PUBLIC',
      referencePrice: 100_000,
    },
  });
  const firstImage = await createImage(tx, owner.id, 'PRODUCT');
  const secondImage = await createImage(tx, owner.id, 'PRODUCT');
  await tx.mediaAttachment.createMany({
    data: [
      { mediaId: secondImage.id, ownerId: product.id, ownerType: 'PRODUCT', position: 1 },
      { mediaId: firstImage.id, ownerId: product.id, ownerType: 'PRODUCT', position: 0 },
    ],
  });
  const batch = await tx.batch.create({
    data: {
      showroomId: showroom.id,
      productId: product.id,
      code: newCode(),
      quantity: 30,
      startDate,
    },
  });
  return { batch, owner, showroom, product, cover, firstImage };
}

describe('GET /api/v1/trace/:batchCode', () => {
  async function createFixtures() {
    return prisma.$transaction(
      async (tx) => {
        const category = await tx.category.create({
          data: { name: `QR ${randomUUID()}`, sortOrder: 0 },
        });
        const active = await createBatch(tx, category.id, 'ACTIVE');
        const locked = await createBatch(tx, category.id, 'LOCKED');
        const milestoneData = { batchId: active.batch.id, description: 'Production log' };

        await tx.batchMilestone.createMany({
          data: [
            {
              ...milestoneData,
              performedDate: startDate,
              createdAt: new Date('2026-11-22'),
              stageName: 'Second',
            },
            {
              ...milestoneData,
              performedDate: new Date('2026-11-21'),
              createdAt: startDate,
              stageName: 'Third',
            },
            {
              batchId: locked.batch.id,
              performedDate: startDate,
              stageName: 'Frame assembly',
              description: 'Assembled the fan frames',
            },
          ],
        });
        const first = await tx.batchMilestone.create({
          data: {
            ...milestoneData,
            performedDate: startDate,
            createdAt: new Date('2026-11-21'),
            stageName: 'First',
          },
        });
        const images = await Promise.all([
          createImage(tx, active.owner.id, 'MILESTONE'),
          createImage(tx, active.owner.id, 'MILESTONE'),
        ]);
        await tx.mediaAttachment.createMany({
          data: images.map(({ id }, position) => ({
            mediaId: id,
            ownerId: first.id,
            ownerType: 'MILESTONE',
            position,
          })),
        });
        return { category, active, locked, images };
      },
      { timeout: 20_000 },
    );
  }

  let fixtures: Awaited<ReturnType<typeof createFixtures>> | undefined;

  beforeAll(async () => {
    const dbUp = await prisma.$queryRaw`SELECT 1`.then(
      () => true,
      () => false,
    );
    if (dbUp) fixtures = await createFixtures();
  });

  beforeEach(({ skip }) => {
    if (!fixtures) skip('PostgreSQL is unavailable');
  });

  afterAll(async () => {
    try {
      if (!fixtures) return;
      const { active, locked, category } = fixtures;
      const batchIds = [active.batch.id, locked.batch.id];
      const ownerIds = [active.owner.id, locked.owner.id];
      const showroomIds = [active.showroom.id, locked.showroom.id];
      await prisma.batchMilestone.deleteMany({ where: { batchId: { in: batchIds } } });
      await prisma.batch.deleteMany({ where: { id: { in: batchIds } } });
      await prisma.product.deleteMany({ where: { showroomId: { in: showroomIds } } });
      await prisma.showroom.deleteMany({ where: { id: { in: showroomIds } } });
      await prisma.mediaAsset.deleteMany({ where: { uploaderId: { in: ownerIds } } });
      await prisma.user.deleteMany({ where: { id: { in: ownerIds } } });
      await prisma.category.delete({ where: { id: category.id } });
      await redis
        .del(`cache:trace:${active.batch.code}`, `cache:trace:${locked.batch.code}`)
        .catch(() => {});
    } finally {
      await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
    }
  });

  it('serves a lowercase code without a token and returns the complete public trace', async () => {
    const { active, images } = fixtures!;
    const res = await request(app)
      .get(`${path}/${active.batch.code.toLowerCase()}`)
      .expect('Cache-Control', 'public, max-age=30')
      .expect(200);

    expect(res.body).toMatchObject({
      showroom: {
        id: active.showroom.id,
        slug: active.showroom.slug,
        latitude: 21.02,
        longitude: 105.58,
        name: active.showroom.name,
        isSuspended: false,
        storyExcerpt: 'Craft story',
        coverImage: {
          id: active.cover.id,
          urls: { large: `/media/${active.cover.storageKey}/large.webp` },
        },
        certificates: [
          { name: 'Latest certificate', issuer: 'Issuer', issuedYear: 2025 },
          { name: 'Older certificate', issuedYear: 2020 },
          { name: 'Undated certificate' },
        ],
      },
      product: {
        id: active.product.id,
        name: active.product.name,
        thumbnail: { id: active.firstImage.id },
      },
      batch: {
        code: active.batch.code,
        quantity: 30,
        startDate: '2026-11-20',
        status: 'IN_PRODUCTION',
      },
      milestones: [
        {
          stageName: 'First',
          performedDate: '2026-11-20',
          images: images.map(({ id }) => ({ id })),
        },
        { stageName: 'Second', performedDate: '2026-11-20', images: [] },
        { stageName: 'Third', performedDate: '2026-11-21', images: [] },
      ],
    });
    expect(Object.keys(res.body).sort()).toEqual(['batch', 'milestones', 'product', 'showroom']);
    expect(res.body.product).not.toHaveProperty('referencePrice');
  });

  it('returns the batch milestone and omits links for a locked owner', async () => {
    const { locked } = fixtures!;
    const res = await request(app).get(`${path}/${locked.batch.code}`).expect(200);

    expect(res.body.milestones).toMatchObject([
      {
        stageName: 'Frame assembly',
        performedDate: '2026-11-20',
        description: 'Assembled the fan frames',
        images: [],
      },
    ]);
    expect(res.body.showroom.isSuspended).toBe(true);
    for (const field of ['id', 'slug', 'latitude', 'longitude']) {
      expect(res.body.showroom).not.toHaveProperty(field);
    }
    expect(res.body.product).not.toHaveProperty('id');
    expect(res.body.product.thumbnail.id).toBe(locked.firstImage.id);
  });

  it.each(['CS-ABCDE-01234', newCode()])('returns ERR-QR-01 for %s', async (code) => {
    const res = await request(app).get(`${path}/${code}`).expect(404);

    expect(res.body.code).toBe('ERR-QR-01');
  });
});
