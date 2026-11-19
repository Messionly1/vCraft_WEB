import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { CATEGORIES, seed, STAGES } from '../../../prisma/seed/prod.seed';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { redis } from '../../shared/redis/client';

const app = createApp();
let dbUp = false;
let existingCategoryNames: string[] = [];
let existingStageNames: string[] = [];
let seeded = false;
let hiddenId: string | undefined;

async function clearCache() {
  await redis.del('cache:categories', 'cache:stages').catch(() => {});
}

afterAll(async () => {
  try {
    if (hiddenId) await prisma.category.delete({ where: { id: hiddenId } });
    if (seeded) {
      await prisma.category.deleteMany({
        where: { name: { in: CATEGORIES.filter((name) => !existingCategoryNames.includes(name)) } },
      });
      await prisma.processStage.deleteMany({
        where: { name: { in: STAGES.filter((name) => !existingStageNames.includes(name)) } },
      });
      await clearCache();
    }
  } finally {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  }
});

describe('PROD reference data', () => {
  beforeAll(async () => {
    dbUp = await prisma.$queryRaw`SELECT 1`.then(
      () => true,
      () => false,
    );
    if (!dbUp) return;
    existingCategoryNames = (await prisma.category.findMany()).map(({ name }) => name);
    existingStageNames = (await prisma.processStage.findMany()).map(({ name }) => name);
    seeded = true;
    await seed(prisma);
    await seed(prisma);
    await clearCache();
  });

  beforeEach(({ skip }) => {
    if (!dbUp) skip('PostgreSQL is unavailable');
  });

  it('seeds six categories and nine stages without duplicates', async () => {
    expect(await prisma.category.count({ where: { name: { in: CATEGORIES } } })).toBe(6);
    expect(await prisma.processStage.count({ where: { name: { in: STAGES } } })).toBe(9);
  });

  it('lists categories in order with a public cache header', async () => {
    const res = await request(app).get('/api/v1/categories').expect(200);
    expect(res.headers['cache-control']).toBe('public, max-age=30');
    expect(res.body.items.map(({ name }: { name: string }) => name)).toEqual(CATEGORIES);
  });

  it('lists stages in order', async () => {
    const res = await request(app).get('/api/v1/process-stages').expect(200);
    expect(res.body.items.map(({ name }: { name: string }) => name)).toEqual(STAGES);
  });

  it('omits hidden categories', async () => {
    const hidden = await prisma.category.create({
      data: { name: 'TEST hidden', sortOrder: 99, status: 'HIDDEN' },
    });
    hiddenId = hidden.id;
    await clearCache();
    const res = await request(app).get('/api/v1/categories').expect(200);
    expect(res.body.items).not.toContainEqual(expect.objectContaining({ id: hiddenId }));
  });

  it('serves both endpoints without a token', async () => {
    await request(app).get('/api/v1/categories').expect(200);
    await request(app).get('/api/v1/process-stages').expect(200);
  });
});
