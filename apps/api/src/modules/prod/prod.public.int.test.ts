import { randomUUID } from 'node:crypto';
import type { ArtisanProfileStatus, ProductStatus, ShowroomStatus } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import type { Schema } from '../../contract';
import { prisma } from '../../shared/db/prisma';
import { invalidatePrefix } from '../../shared/redis/cache';
import { connectRedis, redis } from '../../shared/redis/client';
import { getPublicProductRef, listLatestPublic } from './index';
import { normalizeProductName } from './prod.normalize';

const app = createApp();
const path = '/api/v1/products';
const users: string[] = [];
const showrooms: string[] = [];
const categories: string[] = [];
const products: string[] = [];
const excluded: string[] = [];
const imageIds = [randomUUID(), randomUUID()];
const fanName = 'Quạt lụa vẽ sen';
const fanPublishedAt = new Date('2099-01-02T00:00:00Z');
let dbUp = false;
let category: Awaited<ReturnType<typeof createCategory>>;
let showroom: Awaited<ReturnType<typeof createShowroom>>;
let fanId: string;
let otherShowroomProductId: string;
let otherCategoryProductId: string;
let sluglessProductId: string;
let sluglessShowroom: Awaited<ReturnType<typeof createShowroom>>;

async function createCategory() {
  const category = await prisma.category.create({
    data: { name: `Public product test ${randomUUID()}`, sortOrder: 99 },
    select: { id: true, name: true },
  });
  categories.push(category.id);
  return category;
}

async function createShowroom({
  status = 'PUBLISHED',
  locked = false,
  profileStatus = 'APPROVED',
  slug = status === 'PUBLISHED' ? `public-product-${randomUUID()}` : null,
}: {
  status?: ShowroomStatus;
  locked?: boolean;
  profileStatus?: ArtisanProfileStatus;
  slug?: string | null;
} = {}) {
  const { id: ownerId } = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      role: 'ARTISAN',
      displayName: 'Public product test',
      passwordHash: 'unused',
      status: locked ? 'LOCKED' : 'ACTIVE',
      artisanProfile: {
        create: {
          ownerName: 'Public product test',
          nationalId: '000000000001',
          phone: '0900000000',
          workshopAddress: 'Chàng Sơn',
          status: profileStatus,
        },
      },
    },
  });
  users.push(ownerId);
  const showroom = await prisma.showroom.create({
    data: {
      ownerId,
      name: 'Public product showroom',
      contactPhone: '0900000000',
      status,
      slug,
    },
    select: { id: true, name: true, slug: true, ownerId: true },
  });
  showrooms.push(showroom.id);
  return showroom;
}

async function createProduct({
  showroomId = showroom.id,
  categoryId = category.id,
  name = fanName,
  status = 'PUBLIC',
  referencePrice = 30000,
  publishedAt = fanPublishedAt,
}: {
  showroomId?: string;
  categoryId?: string;
  name?: string;
  status?: ProductStatus;
  referencePrice?: number | null;
  publishedAt?: Date;
} = {}) {
  const { id } = await prisma.product.create({
    data: {
      showroomId,
      categoryId,
      name,
      nameNormalized: normalizeProductName(name),
      status,
      referencePrice,
      publishedAt,
    },
  });
  products.push(id);
  return id;
}

async function clearCache() {
  try {
    await invalidatePrefix('cache:products:');
    if (products.length > 0) await redis.del(...products.map((id) => `cache:product:${id}`));
  } catch {
    // Redis có thể không chạy khi kiểm thử.
  }
}

function list(query: object, status = 200) {
  return request(app).get(path).query(query).expect(status);
}

function detail(id: string, status = 200) {
  return request(app).get(`${path}/${id}`).expect(status);
}

function cardIds(items: Schema<'ProductCard'>[]) {
  return items.map(({ id }) => id);
}

describe('Public products', () => {
  beforeAll(async () => {
    dbUp = await prisma.$queryRaw`SELECT 1`.then(
      () => true,
      () => false,
    );
    if (!dbUp) return;
    await connectRedis();
    category = await createCategory();
    const otherCategory = await createCategory();
    showroom = await createShowroom();
    const otherShowroom = await createShowroom();
    const draftShowroom = await createShowroom({ status: 'DRAFT' });
    const lockedShowroom = await createShowroom({ locked: true });
    const pendingShowroom = await createShowroom({ profileStatus: 'PENDING' });
    sluglessShowroom = await createShowroom({ slug: null });

    fanId = await createProduct();
    const earlier = new Date('2099-01-01T00:00:00Z');
    otherShowroomProductId = await createProduct({
      showroomId: otherShowroom.id,
      name: 'Quạt tre',
      referencePrice: 30000,
      publishedAt: earlier,
    });
    otherCategoryProductId = await createProduct({
      categoryId: otherCategory.id,
      name: 'Quạt vải',
      referencePrice: 40000,
      publishedAt: earlier,
    });
    sluglessProductId = await createProduct({
      showroomId: sluglessShowroom.id,
      categoryId: otherCategory.id,
      publishedAt: new Date('2099-01-01T12:00:00Z'),
    });
    const later = new Date('2099-01-03T00:00:00Z');
    excluded.push(await createProduct({ referencePrice: null, publishedAt: later }));
    excluded.push(await createProduct({ status: 'HIDDEN', publishedAt: later }));
    excluded.push(await createProduct({ status: 'DRAFT', publishedAt: later }));
    for (const unavailable of [draftShowroom, lockedShowroom, pendingShowroom]) {
      excluded.push(await createProduct({ showroomId: unavailable.id, publishedAt: later }));
    }

    await prisma.product.createMany({
      data: Array.from({ length: 24 }, (_, i) => ({
        showroomId: showroom.id,
        categoryId: category.id,
        name: `Quạt giấy ${i}`,
        nameNormalized: `quat giay ${i}`,
        status: 'PUBLIC',
        referencePrice: 10000,
        publishedAt: new Date(Date.UTC(2098, 0, i + 1)),
      })),
    });
    for (const [position, id] of imageIds.entries()) {
      await prisma.mediaAsset.create({
        data: {
          id,
          uploaderId: showroom.ownerId,
          context: 'PRODUCT',
          visibility: 'PUBLIC',
          originalName: 'fan.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 100,
          storageKey: `test/${id}`,
          attachments: { create: { ownerType: 'PRODUCT', ownerId: fanId, position } },
        },
      });
    }
  });

  beforeEach(async ({ skip }) => {
    if (!dbUp) skip('PostgreSQL is unavailable');
    else await clearCache();
  });

  afterAll(async () => {
    try {
      if (!dbUp) return;
      await clearCache();
      await prisma.mediaAsset.deleteMany({ where: { uploaderId: { in: users } } });
      await prisma.product.deleteMany({ where: { showroomId: { in: showrooms } } });
      await prisma.showroom.deleteMany({ where: { id: { in: showrooms } } });
      await prisma.user.deleteMany({ where: { id: { in: users } } });
      await prisma.category.deleteMany({ where: { id: { in: categories } } });
    } finally {
      await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
    }
  });

  it('lists only visible products with the first image and the showroom reference', async () => {
    const query = {
      categoryId: category.id,
      showroomId: 'invalid',
      sort: 'invalid',
      page: 'invalid',
    };
    const first = await list(query);
    const second = await list({ ...query, page: 2 });
    expect(first.headers['cache-control']).toBe('no-cache');
    expect(first.body.meta).toEqual({ page: 1, pageSize: 24, total: 26 });
    expect(first.body.items).toHaveLength(24);
    expect(second.body.items).toHaveLength(2);
    expect(first.body.items[0]).toMatchObject({
      id: fanId,
      name: fanName,
      referencePrice: 30000,
      category,
      thumbnail: { id: imageIds[0], urls: { thumb: `/media/test/${imageIds[0]}/thumb.webp` } },
      showroom: { id: showroom.id, name: showroom.name, slug: showroom.slug },
    });
    expect(first.body.items[0].showroom).not.toHaveProperty('ownerId');
    const ids = cardIds([...first.body.items, ...second.body.items]);
    expect(ids).toContain(otherShowroomProductId);
    for (const id of excluded) expect(ids).not.toContain(id);
  });

  it('combines category and showroom filters and paginates at 24 items', async () => {
    const query = { categoryId: category.id, showroomId: showroom.id };
    const first = await list(query);
    const second = await list({ ...query, page: 2 });
    expect(first.body.meta).toEqual({ page: 1, pageSize: 24, total: 25 });
    expect(first.body.items).toHaveLength(24);
    expect(second.body.meta).toEqual({ page: 2, pageSize: 24, total: 25 });
    expect(second.body.items).toMatchObject([{ name: 'Quạt giấy 0' }]);
    const ids = cardIds([...first.body.items, ...second.body.items]);
    expect(ids).not.toContain(otherCategoryProductId);
    expect(ids).not.toContain(otherShowroomProductId);
  });

  it('finds all words in any order', async () => {
    for (const q of ['lua sen', 'sen lụa']) {
      const result = await list({ categoryId: category.id, q });
      expect(cardIds(result.body.items)).toEqual([fanId]);
    }
    expect((await list({ categoryId: category.id, q: 'sen xanh' })).body.items).toEqual([]);
  });

  it('sorts prices in both directions and breaks price ties by newest publication', async () => {
    const query = { categoryId: category.id };
    const ascending = await list({ ...query, sort: 'price_asc' });
    expect(
      ascending.body.items.map(({ referencePrice }: Schema<'ProductCard'>) => referencePrice),
    ).toEqual(Array<number>(24).fill(10000));
    const last = await list({ ...query, sort: 'price_asc', page: 2 });
    expect(cardIds(last.body.items)).toEqual([fanId, otherShowroomProductId]);
    const descending = await list({ ...query, sort: 'price_desc' });
    expect(cardIds(descending.body.items).slice(0, 2)).toEqual([fanId, otherShowroomProductId]);
  });

  it('serves public detail with ordered images and rejects unavailable or invalid ids', async () => {
    const res = await detail(fanId.toUpperCase());
    expect(res.headers['cache-control']).toBe('no-cache');
    const product = res.body as Schema<'ProductPublic'>;
    expect(product).toMatchObject({
      id: fanId,
      name: fanName,
      category,
      referencePrice: 30000,
      showroom: { id: showroom.id, name: showroom.name, slug: showroom.slug },
      recentBatches: [],
    });
    expect(product.images.map(({ id }) => id)).toEqual(imageIds);
    expect(product).not.toHaveProperty('description');
    for (const id of [...excluded, randomUUID(), 'malformed']) {
      expect((await detail(id, 404)).body.code).toBe('ERR-PROD-04');
    }
  });

  it('returns cards and detail for a showroom without a slug', async () => {
    const showroomRef = { id: sluglessShowroom.id, name: sluglessShowroom.name };
    const { body } = await list({ showroomId: sluglessShowroom.id });
    expect(cardIds(body.items)).toEqual([sluglessProductId]);
    expect(body.items[0].showroom).toStrictEqual(showroomRef);
    expect((await detail(sluglessProductId)).body.showroom).toStrictEqual(showroomRef);
    const latest = await listLatestPublic(24);
    expect(latest.find(({ id }) => id === sluglessProductId)?.showroom).toStrictEqual(showroomRef);
  });

  it('returns live RFQ references and the newest visible cards for the home page', async () => {
    expect(await getPublicProductRef(fanId.toUpperCase())).toEqual({
      id: fanId,
      name: fanName,
      categoryId: category.id,
      showroomId: showroom.id,
    });
    for (const id of [...excluded, randomUUID(), 'malformed']) {
      expect(await getPublicProductRef(id)).toBeNull();
    }
    const { body } = await list({ categoryId: category.id });
    expect(await listLatestPublic(1)).toEqual([body.items[0]]);
    const latest = await listLatestPublic(Number.MAX_SAFE_INTEGER);
    expect(latest).toHaveLength(24);
    for (const id of excluded) expect(cardIds(latest)).not.toContain(id);
  });
});

it('rejects queries that normalize to no words with the same field error as short queries', async () => {
  const short = await list({ q: ' a ' }, 400);
  expect(short.body.code).toBe('ERR-PROD-01');
  expect(short.body.details.fields).toContainEqual(expect.objectContaining({ field: 'q' }));
  const emptyAfterNormalization = await list({ q: '\u0301\u0301' }, 400);
  expect(emptyAfterNormalization.body).toEqual(short.body);
});

it.each([0, -1, NaN, 1.5, Infinity])(
  'returns no latest cards for an invalid limit of %s',
  async (n) => {
    expect(await listLatestPublic(n)).toEqual([]);
  },
);
