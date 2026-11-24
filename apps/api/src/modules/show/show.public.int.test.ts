import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import type { ArtisanProfileStatus, ProductStatus, ShowroomStatus } from '@prisma/client';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import type { Schema } from '../../contract';
import { prisma } from '../../shared/db/prisma';
import { invalidatePrefix } from '../../shared/redis/cache';
import { connectRedis, redis } from '../../shared/redis/client';
import { vnDate } from '../../shared/time/vn';
import { generateBatchCode } from '../batch/batch.code';
import { completeBatch, createBatch, deleteBatch } from '../batch/batch.service';
import { getProduct } from '../prod/prod.service';
import { getShowroom } from './show.service';

const app = createApp();
const directoryPath = '/api/v1/showrooms';
const collectionPath = '/api/v1/me/showroom/collection';
const productsPath = '/api/v1/me/products';
const publicProductsPath = '/api/v1/products';
const phone = '0900000000';
const address = 'Làng quạt Chàng Sơn, Thạch Thất';
const story = 'Gia đình chúng tôi đã làm quạt tre và quạt giấy nhiều thế hệ tại làng Chàng Sơn.';
const owners: string[] = [];
const categories: string[] = [];
const stages: string[] = [];
let dbUp = false;

async function clearBatchBlockCache(slug: string, ...productIds: string[]) {
  try {
    await redis.del(`cache:showroom:${slug}`, ...productIds.map((id) => `cache:product:${id}`));
  } catch {
    // Redis có thể không chạy khi kiểm thử.
  }
}

async function clearCache() {
  try {
    await Promise.all([invalidatePrefix('cache:showroom:'), invalidatePrefix('cache:showrooms:')]);
  } catch {
    // Redis có thể không chạy khi kiểm thử.
  }
}

async function makeCategory(status: 'ACTIVE' | 'HIDDEN' = 'ACTIVE') {
  const category = await prisma.category.create({
    data: { name: `Test ${randomUUID()}`, sortOrder: 99, status },
  });
  categories.push(category.id);
  return category;
}

async function makeStage() {
  const stage = await prisma.processStage.create({
    data: { name: `Test ${randomUUID()}`, sortOrder: randomInt(10000, 2000000000) },
  });
  stages.push(stage.id);
  return stage;
}

async function makeImage(ownerId: string, context: 'PRODUCT' | 'SHOWROOM' = 'SHOWROOM') {
  const id = randomUUID();
  return prisma.mediaAsset.create({
    data: {
      id,
      uploaderId: ownerId,
      context,
      visibility: 'PUBLIC',
      originalName: 'test.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 120,
      storageKey: `2026/11/${id}`,
    },
  });
}

async function makeShowroom({
  name = 'Xưởng quạt',
  status = 'PUBLISHED',
  locked = false,
  profileStatus = 'APPROVED',
  categoryId,
  stageId,
}: {
  name?: string;
  status?: ShowroomStatus;
  locked?: boolean;
  profileStatus?: ArtisanProfileStatus;
  categoryId?: string;
  stageId?: string;
} = {}) {
  const owner = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      role: 'ARTISAN',
      status: locked ? 'LOCKED' : 'ACTIVE',
      displayName: 'Public showroom test',
      passwordHash: 'unused',
      artisanProfile: {
        create: {
          ownerName: 'Owner profile',
          status: profileStatus,
          nationalId: '000000000001',
          phone,
          workshopAddress: address,
        },
      },
    },
  });
  owners.push(owner.id);
  const cover = await makeImage(owner.id);
  const slug = `public-showroom-${randomUUID()}`;
  const showroom = await prisma.showroom.create({
    data: {
      ownerId: owner.id,
      slug,
      status,
      name,
      story,
      contactPhone: phone,
      address,
      latitude: env.VILLAGE_CENTER_LAT,
      longitude: env.VILLAGE_CENTER_LNG,
      acceptsVisitors: true,
      coverImageId: cover.id,
      publishedAt: status === 'PUBLISHED' ? new Date() : null,
      categories: categoryId ? { connect: { id: categoryId } } : undefined,
      stages: stageId ? { connect: { id: stageId } } : undefined,
    },
  });
  return { ...showroom, slug, ownerEmail: owner.email, cover };
}

async function ownerToken(ownerId: string) {
  const session = await prisma.session.create({
    data: {
      userId: ownerId,
      tokenHash: randomBytes(32).toString('hex'),
      expiresAt: new Date(Date.now() + 3600_000),
    },
  });
  return jwt.sign({ sub: ownerId, sid: session.id, role: 'ARTISAN' }, env.JWT_ACCESS_SECRET, {
    expiresIn: '15m',
  });
}

function makeProduct(
  showroomId: string,
  categoryId: string,
  order: number,
  status: ProductStatus = 'PUBLIC',
) {
  return prisma.product.create({
    data: {
      showroomId,
      categoryId,
      name: `Quạt ${order}`,
      nameNormalized: `quat ${order}`,
      status,
      referencePrice: 20000,
      collectionOrder: order,
      publishedAt: status === 'DRAFT' ? null : new Date(),
    },
  });
}

function ids(items: { id: string }[]) {
  return items.map(({ id }) => id);
}

function directory(query: { categoryId?: string; stageId?: string; page?: number }, status = 200) {
  return request(app).get(directoryPath).query(query).expect(status);
}

function detail(slug: string, status = 200) {
  return request(app).get(`${directoryPath}/${slug}`).expect(status);
}

function orderCollection(token: string, input: Schema<'CollectionInput'>, status = 200) {
  return request(app)
    .put(collectionPath)
    .auth(token, { type: 'bearer' })
    .send(input)
    .expect(status);
}

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  if (dbUp) await connectRedis();
});

afterAll(async () => {
  try {
    if (owners.length) {
      const ownedBatches = { showroom: { ownerId: { in: owners } } };
      await prisma.batchMilestone.deleteMany({ where: { batch: ownedBatches } });
      await prisma.batch.deleteMany({ where: ownedBatches });
      await prisma.product.deleteMany({ where: { showroom: { ownerId: { in: owners } } } });
      await prisma.showroom.deleteMany({ where: { ownerId: { in: owners } } });
      await prisma.mediaAsset.deleteMany({ where: { uploaderId: { in: owners } } });
      await prisma.user.deleteMany({ where: { id: { in: owners } } });
    }
    if (categories.length) await prisma.category.deleteMany({ where: { id: { in: categories } } });
    if (stages.length) await prisma.processStage.deleteMany({ where: { id: { in: stages } } });
    if (dbUp) await clearCache();
  } finally {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  }
});

it('requires authentication to set showroom collection order', async () => {
  await request(app)
    .put(collectionPath)
    .send({ featuredProductIds: [], collectionOrder: [] })
    .expect(401);
});

describe('public showroom API', () => {
  beforeEach(async ({ skip }) => {
    if (!dbUp) skip('PostgreSQL is unavailable');
    await clearCache();
  });

  it('lists only visible workshops, applies filters together and paginates the Vietnamese order', async () => {
    const category = await makeCategory();
    const stage = await makeStage();
    const filters = { categoryId: category.id, stageId: stage.id };
    const [dong, dan, ...aNames] = await Promise.all([
      makeShowroom({ name: 'Đông', ...filters }),
      makeShowroom({ name: 'Dân', ...filters }),
      ...Array.from({ length: 11 }, (_, index) =>
        makeShowroom({ name: `An ${index.toString().padStart(2, '0')}`, ...filters }),
      ),
    ]);
    const categoryOnly = await makeShowroom({ categoryId: category.id });
    const stageOnly = await makeShowroom({ stageId: stage.id });
    await Promise.all([
      makeShowroom({ ...filters, status: 'DRAFT' }),
      makeShowroom({ ...filters, locked: true }),
      makeShowroom({ ...filters, profileStatus: 'PENDING' }),
    ]);

    const [first, second, byCategory, byStage] = await Promise.all([
      directory(filters),
      directory({ ...filters, page: 2 }),
      directory({ categoryId: category.id }),
      directory({ stageId: stage.id }),
    ]);
    expect(first.headers['cache-control']).toBe('public, max-age=30');
    expect(first.body.meta).toEqual({ page: 1, pageSize: 12, total: 13 });
    expect(second.body.meta).toEqual({ page: 2, pageSize: 12, total: 13 });
    expect(ids(first.body.items)).toEqual([...ids(aNames), dan.id]);
    expect(ids(second.body.items)).toEqual([dong.id]);
    expect(second.body.items[0]).toEqual({
      id: dong.id,
      name: 'Đông',
      slug: dong.slug,
      coverImage: expect.objectContaining({
        urls: expect.objectContaining({ thumb: expect.any(String) }),
      }),
      categories: [{ id: category.id, name: category.name }],
      stages: [{ id: stage.id, name: stage.name }],
      acceptsVisitors: true,
    });
    expect(byCategory.body.meta.total).toBe(14);
    expect(byStage.body.meta.total).toBe(14);
    expect(ids((await directory({ categoryId: category.id, page: 2 })).body.items)).toContain(
      categoryOnly.id,
    );
    expect(ids((await directory({ stageId: stage.id, page: 2 })).body.items)).toContain(
      stageOnly.id,
    );
  });

  it('rejects unknown or malformed filters and hidden categories with ERR-SHOW-10', async () => {
    const hidden = await makeCategory('HIDDEN');
    for (const query of [
      { categoryId: hidden.id },
      { categoryId: randomUUID() },
      { stageId: randomUUID() },
      { stageId: 'invalid' },
    ]) {
      expect((await directory(query, 400)).body.code).toBe('ERR-SHOW-10');
    }
  });

  it('serves all public blocks and excludes private profile data and non-public products', async () => {
    const category = await makeCategory();
    const stage = await makeStage();
    const workshop = await makeShowroom({ categoryId: category.id, stageId: stage.id });
    const image = await makeImage(workshop.ownerId);
    await prisma.showroom.update({
      where: { id: workshop.id },
      data: {
        familyHistory: 'Ba thế hệ làm nghề',
        contactEmail: 'contact@example.test',
        otherLinks: 'https://example.test/',
        artisans: { create: { name: 'Nghệ nhân', bio: 'Thợ quạt', portraitImageId: image.id } },
        certificates: {
          create: [
            { name: 'Chứng nhận cũ', issuedYear: 2000 },
            { name: 'Chứng nhận mới', issuedYear: 2020 },
          ],
        },
        openingHours: {
          create: { weekday: 1, isClosed: false, openTime: '08:00', closeTime: '17:00' },
        },
      },
    });
    await prisma.mediaAttachment.create({
      data: {
        ownerType: 'SHOWROOM_GALLERY',
        ownerId: workshop.id,
        mediaId: image.id,
        alt: 'Ảnh xưởng',
      },
    });
    const [first, ...rest] = await Promise.all([
      makeProduct(workshop.id, category.id, 1),
      ...Array.from({ length: 24 }, (_, index) => makeProduct(workshop.id, category.id, index + 2)),
    ]);
    await makeProduct(workshop.id, category.id, 0, 'DRAFT');
    await makeProduct(workshop.id, category.id, 0, 'HIDDEN');
    const productImage = await makeImage(workshop.ownerId, 'PRODUCT');
    await prisma.mediaAttachment.create({
      data: { ownerType: 'PRODUCT', ownerId: first.id, mediaId: productImage.id },
    });

    const { body, headers } = await detail(workshop.slug);
    expect(headers['cache-control']).toBe('public, max-age=30');
    expect(body).toMatchObject({
      id: workshop.id,
      slug: workshop.slug,
      name: workshop.name,
      coverImage: { id: workshop.cover.id, urls: { large: expect.any(String) } },
      categories: [{ id: category.id, name: category.name }],
      stages: [{ id: stage.id, name: stage.name }],
      story,
      familyHistory: 'Ba thế hệ làm nghề',
      address,
      latitude: expect.any(Number),
      longitude: expect.any(Number),
      contactPhone: phone,
      contactEmail: 'contact@example.test',
      otherLinks: 'https://example.test/',
      acceptsVisitors: true,
      openingHours: [{ weekday: 1, isClosed: false, openTime: '08:00', closeTime: '17:00' }],
      isOpenNow: expect.any(Boolean),
      artisans: [{ name: 'Nghệ nhân', bio: 'Thợ quạt', portrait: { id: image.id } }],
      certificates: [{ issuedYear: 2020 }, { issuedYear: 2000 }],
      gallery: [{ id: image.id, alt: 'Ảnh xưởng' }],
      featuredProducts: [],
      recentBatches: [],
      productTotal: 25,
    });
    expect(body.products[0].thumbnail.id).toBe(productImage.id);
    expect(ids(body.products)).toEqual(ids([first, ...rest.slice(0, 23)]));
    expect(JSON.stringify(body)).not.toContain(workshop.ownerEmail);
    for (const key of ['owner', 'ownerId', 'artisanProfile', 'nationalId'])
      expect(body).not.toHaveProperty(key);
  });

  it('returns empty blocks without nulls when the workshop has only publication data', async () => {
    const workshop = await makeShowroom();
    const { body } = await detail(workshop.slug);
    expect(body).toMatchObject({
      artisans: [],
      certificates: [],
      gallery: [],
      openingHours: [],
      products: [],
      featuredProducts: [],
      recentBatches: [],
      isOpenNow: false,
      productTotal: 0,
    });
    for (const key of ['familyHistory', 'contactEmail', 'otherLinks'])
      expect(body).not.toHaveProperty(key);
  });

  it('shows the five newest batches of public products and scopes product detail to one product', async () => {
    const workshop = await makeShowroom();
    const category = await makeCategory();
    const [first, second, hidden] = await Promise.all([
      makeProduct(workshop.id, category.id, 1),
      makeProduct(workshop.id, category.id, 2),
      makeProduct(workshop.id, category.id, 3, 'HIDDEN'),
    ]);
    const [lowerId, higherId] = [randomUUID(), randomUUID()].sort();
    const hiddenBatchCode = generateBatchCode();
    const batches = await Promise.all(
      [first, second, first, second, first, second, hidden].map((product, index) =>
        prisma.batch.create({
          data: {
            id: index === 4 ? lowerId : index === 5 ? higherId : undefined,
            code: product.id === hidden.id ? hiddenBatchCode : generateBatchCode(),
            productId: product.id,
            showroomId: workshop.id,
            quantity: 12,
            startDate: new Date('2026-11-01'),
            createdAt: new Date(Date.UTC(2026, 10, index === 5 ? 5 : index + 1)),
            status: index % 2 ? 'COMPLETED' : 'IN_PRODUCTION',
          },
          include: { product: { select: { name: true } } },
        }),
      ),
    );
    const summaries = batches.map(({ code, status, product }) => ({
      code,
      productName: product.name,
      status,
      publicUrl: `${env.PUBLIC_BASE_URL.replace(/\/+$/, '')}/lo/${code}`,
    }));
    await clearBatchBlockCache(workshop.slug, first.id, second.id, hidden.id);

    expect((await detail(workshop.slug)).body.recentBatches).toEqual([
      summaries[4],
      summaries[5],
      summaries[3],
      summaries[2],
      summaries[1],
    ]);
    const response = await request(app).get(`${publicProductsPath}/${first.id}`).expect(200);
    expect(response.body.recentBatches).toEqual([summaries[4], summaries[2], summaries[0]]);
    await request(app).get(`/api/v1/trace/${hiddenBatchCode}`).expect(200);
  });

  it('refreshes both recent batch blocks after creation, completion and deletion', async () => {
    const workshop = await makeShowroom();
    const category = await makeCategory();
    const product = await makeProduct(workshop.id, category.id, 1);
    const artisan = { showroomId: workshop.id, artisanId: workshop.ownerId };
    const input = { productId: product.id, quantity: 12, startDate: vnDate() };
    await clearBatchBlockCache(workshop.slug, product.id);

    async function expectRecentBatches(expected: Pick<Schema<'RecentBatch'>, 'code' | 'status'>[]) {
      const [showroom, productDetail] = await Promise.all([
        getShowroom(workshop.slug),
        getProduct(product.id),
      ]);
      for (const detail of [showroom, productDetail]) {
        expect(detail.recentBatches.map(({ code, status }) => ({ code, status }))).toEqual(
          expected,
        );
      }
    }

    await expectRecentBatches([]);
    const batch = await createBatch(artisan, input);
    const inProduction = { code: batch.code, status: batch.status };
    await expectRecentBatches([inProduction]);
    await deleteBatch(workshop.id, batch.id);
    await expectRecentBatches([]);

    const toComplete = await createBatch(artisan, input);
    await prisma.batchMilestone.create({
      data: {
        batchId: toComplete.id,
        stageName: 'Fan assembly',
        performedDate: new Date(input.startDate),
        description: 'Assembled the fan frames.',
      },
    });
    await expectRecentBatches([{ code: toComplete.code, status: 'IN_PRODUCTION' }]);
    await completeBatch(artisan, toComplete.id);
    await expectRecentBatches([{ code: toComplete.code, status: 'COMPLETED' }]);
  });

  it('uses ERR-SHOW-06 for missing, unpublished, locked and unapproved workshops', async () => {
    const draft = await makeShowroom({ status: 'DRAFT' });
    const locked = await makeShowroom({ locked: true });
    const pending = await makeShowroom({ profileStatus: 'PENDING' });
    for (const slug of ['unknown', 'a'.repeat(61), draft.slug, locked.slug, pending.slug]) {
      expect((await detail(slug, 404)).body.code).toBe('ERR-SHOW-06');
    }
  });

  it('checks visibility even when the directory and detail have been cached', async () => {
    const category = await makeCategory();
    const workshop = await makeShowroom({ categoryId: category.id });
    await detail(workshop.slug);
    expect(ids((await directory({ categoryId: category.id })).body.items)).toEqual([workshop.id]);
    await prisma.user.update({ where: { id: workshop.ownerId }, data: { status: 'LOCKED' } });
    expect((await detail(workshop.slug, 404)).body.code).toBe('ERR-SHOW-06');
    expect((await directory({ categoryId: category.id })).body.items).toEqual([]);
  });

  it('writes three featured positions and a custom collection order and evicts them after hiding', async () => {
    const category = await makeCategory();
    const workshop = await makeShowroom();
    const token = await ownerToken(workshop.ownerId);
    const [first, second, third, fourth] = await Promise.all([
      makeProduct(workshop.id, category.id, 1),
      makeProduct(workshop.id, category.id, 2),
      makeProduct(workshop.id, category.id, 3),
      makeProduct(workshop.id, category.id, 4),
    ]);
    const featuredProductIds = [third.id, first.id, second.id];
    const collectionOrder = [fourth.id, second.id, first.id, third.id];
    expect(ids((await detail(workshop.slug)).body.featuredProducts)).toEqual([]);
    const { body } = await orderCollection(token, { featuredProductIds, collectionOrder });
    expect(body.featuredProductIds).toEqual(featuredProductIds);
    expect(body.collectionProductIds).toEqual(collectionOrder);
    const ordered = (await detail(workshop.slug)).body;
    expect(ids(ordered.featuredProducts)).toEqual(featuredProductIds);
    expect(ids(ordered.products)).toEqual(collectionOrder);

    await request(app)
      .patch(`${productsPath}/${third.id}`)
      .auth(token, { type: 'bearer' })
      .send({ status: 'HIDDEN', version: third.version })
      .expect(200);
    const hidden = (await detail(workshop.slug)).body;
    expect(ids(hidden.featuredProducts)).toEqual([first.id, second.id]);
    expect(ids(hidden.products)).toEqual([fourth.id, second.id, first.id]);
    expect(hidden.productTotal).toBe(3);
    expect(
      (await prisma.product.findUniqueOrThrow({ where: { id: third.id } })).featuredOrder,
    ).toBeNull();

    await request(app)
      .delete(`${productsPath}/${first.id}`)
      .auth(token, { type: 'bearer' })
      .expect(204);
    expect(ids((await detail(workshop.slug)).body.featuredProducts)).toEqual([second.id]);
  });

  it('rejects excess featured products and orders containing foreign, hidden, missing or repeated ids', async () => {
    const category = await makeCategory();
    const workshop = await makeShowroom();
    const foreignWorkshop = await makeShowroom();
    const token = await ownerToken(workshop.ownerId);
    const products = await Promise.all(
      Array.from({ length: 7 }, (_, index) => makeProduct(workshop.id, category.id, index + 1)),
    );
    const collectionOrder = ids(products);
    const foreign = await makeProduct(foreignWorkshop.id, category.id, 1);
    const hidden = await makeProduct(workshop.id, category.id, 8, 'HIDDEN');
    expect(
      (await orderCollection(token, { featuredProductIds: collectionOrder, collectionOrder }, 400))
        .body.code,
    ).toBe('ERR-SHOW-05');
    for (const input of [
      { featuredProductIds: [foreign.id], collectionOrder },
      { featuredProductIds: [hidden.id], collectionOrder },
      { featuredProductIds: [], collectionOrder: [foreign.id, ...collectionOrder.slice(1)] },
      { featuredProductIds: [], collectionOrder: [hidden.id, ...collectionOrder.slice(1)] },
      { featuredProductIds: [], collectionOrder: collectionOrder.slice(1) },
      {
        featuredProductIds: [],
        collectionOrder: [...collectionOrder.slice(1), ...collectionOrder.slice(1, 2)],
      },
    ]) {
      expect((await orderCollection(token, input, 400)).body.code).toBe('ERR-SHOW-07');
    }
    expect(ids((await detail(workshop.slug)).body.products)).toEqual(collectionOrder);
  });

  it('appends a draft to the collection when published for the first time', async () => {
    const category = await makeCategory();
    const workshop = await makeShowroom();
    const token = await ownerToken(workshop.ownerId);
    const draft = await makeProduct(workshop.id, category.id, 1, 'DRAFT');
    const existing = await makeProduct(workshop.id, category.id, 2);
    const image = await makeImage(workshop.ownerId, 'PRODUCT');
    await prisma.mediaAttachment.create({
      data: { ownerType: 'PRODUCT', ownerId: draft.id, mediaId: image.id },
    });
    expect(ids((await detail(workshop.slug)).body.products)).toEqual([existing.id]);
    await request(app)
      .patch(`${productsPath}/${draft.id}`)
      .auth(token, { type: 'bearer' })
      .send({ status: 'PUBLIC', version: draft.version })
      .expect(200);
    expect(ids((await detail(workshop.slug)).body.products)).toEqual([existing.id, draft.id]);
    const published = await prisma.product.findUniqueOrThrow({ where: { id: draft.id } });
    expect(published.collectionOrder).toBe(existing.collectionOrder + 1);
    expect(published.publishedAt).toBeInstanceOf(Date);
  });
});
