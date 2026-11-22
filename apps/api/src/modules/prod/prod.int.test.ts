import { randomBytes, randomUUID } from 'node:crypto';
import type { ArtisanProfileStatus, Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { CATEGORIES, seed, STAGES } from '../../../prisma/seed/prod.seed';
import { createApp } from '../../app';
import { env } from '../../config/env';
import type { Schema } from '../../contract';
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

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
});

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

  it('lists categories in order with cache revalidation', async () => {
    const res = await request(app).get('/api/v1/categories').expect(200);
    expect(res.headers['cache-control']).toBe('no-cache');
    const items = res.body.items as Schema<'Category'>[];
    const seededNames = items.map(({ name }) => name).filter((name) => CATEGORIES.includes(name));
    expect(seededNames).toEqual(CATEGORIES);
  });

  it('lists stages in order with cache revalidation', async () => {
    const res = await request(app).get('/api/v1/process-stages').expect(200);
    expect(res.headers['cache-control']).toBe('no-cache');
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

describe('Artisan product management', () => {
  const path = '/api/v1/me/products';
  const users: string[] = [];
  const showrooms: string[] = [];
  const categories: string[] = [];
  let artisan: Awaited<ReturnType<typeof createArtisan>>;
  let other: Awaited<ReturnType<typeof createArtisan>>;
  let categoryId: string;
  let hiddenCategoryId: string;

  async function createUser(role: Role) {
    const { id } = await prisma.user.create({
      data: {
        email: `${randomUUID()}@example.test`,
        role,
        displayName: 'Product test',
        passwordHash: 'unused',
      },
    });
    users.push(id);
    const { id: sid } = await prisma.session.create({
      data: {
        userId: id,
        tokenHash: randomBytes(32).toString('hex'),
        expiresAt: new Date(Date.now() + 3600_000),
      },
    });
    return {
      id,
      token: jwt.sign({ sub: id, sid, role }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' }),
    };
  }

  async function createArtisan(status: ArtisanProfileStatus = 'APPROVED', withShowroom = true) {
    const user = await createUser('ARTISAN');
    await prisma.artisanProfile.create({
      data: {
        userId: user.id,
        status,
        ownerName: 'Product test',
        nationalId: '000000000001',
        phone: '0900000000',
        workshopAddress: 'Chàng Sơn',
      },
    });
    if (!withShowroom) return { ...user, showroomId: undefined };
    const { id: showroomId } = await prisma.showroom.create({
      data: { ownerId: user.id, name: 'Product test', contactPhone: '0900000000' },
    });
    showrooms.push(showroomId);
    return { ...user, showroomId };
  }

  async function createImage(uploaderId = artisan.id) {
    const id = randomUUID();
    await prisma.mediaAsset.create({
      data: {
        id,
        uploaderId,
        context: 'PRODUCT',
        visibility: 'PUBLIC',
        originalName: 'fan.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 100,
        width: 20,
        height: 30,
        storageKey: `test/${id}`,
      },
    });
    return { mediaId: id };
  }

  function post(data: object, token = artisan.token) {
    return request(app).post(path).auth(token, { type: 'bearer' }).send(data);
  }

  function patch(id: string, data: object, token = artisan.token) {
    return request(app).patch(`${path}/${id}`).auth(token, { type: 'bearer' }).send(data);
  }

  function get(id: string, token = artisan.token) {
    return request(app).get(`${path}/${id}`).auth(token, { type: 'bearer' });
  }

  function remove(id: string, token = artisan.token) {
    return request(app).delete(`${path}/${id}`).auth(token, { type: 'bearer' });
  }

  function draft(): Schema<'ProductInput'> {
    return { name: 'Quạt Đỏ Chàng Sơn', categoryId, status: 'DRAFT' };
  }

  async function createDraft(overrides: Partial<Schema<'ProductInput'>> = {}) {
    const res = await post({ ...draft(), ...overrides }).expect(201);
    return res.body as Schema<'MyProduct'>;
  }

  beforeAll(async () => {
    if (!dbUp) return;
    artisan = await createArtisan();
    other = await createArtisan();
    for (const status of ['ACTIVE', 'HIDDEN'] as const) {
      const { id } = await prisma.category.create({
        data: { name: `Product test ${randomUUID()}`, sortOrder: 99, status },
      });
      categories.push(id);
      if (status === 'ACTIVE') categoryId = id;
      else hiddenCategoryId = id;
    }
  });

  afterAll(async () => {
    if (users.length === 0) return;
    await prisma.quoteRequest.deleteMany({ where: { buyerId: { in: users } } });
    await prisma.batch.deleteMany({ where: { showroomId: { in: showrooms } } });
    await prisma.mediaAsset.deleteMany({ where: { uploaderId: { in: users } } });
    await prisma.product.deleteMany({ where: { showroomId: { in: showrooms } } });
    await prisma.showroom.deleteMany({ where: { id: { in: showrooms } } });
    await prisma.user.deleteMany({ where: { id: { in: users } } });
    await prisma.category.deleteMany({ where: { id: { in: categories } } });
  });

  beforeEach(({ skip }) => {
    if (!dbUp) skip('PostgreSQL is unavailable');
  });

  it('checks authentication, role, approval and showroom before serving Artisan data', async () => {
    await request(app).get(path).expect(401);
    const buyer = await createUser('BUYER');
    const pending = await createArtisan('PENDING', false);
    const noShowroom = await createArtisan('APPROVED', false);
    for (const user of [buyer, pending]) {
      const res = await post({}, user.token).expect(403);
      expect(res.body.code).toBe('ERR-AUTH-03');
    }
    const res = await post(draft(), noShowroom.token).expect(404);
    expect(res.body.code).toBe('ERR-SYS-01');
  });

  it('creates drafts in the authenticated showroom and allocates distinct collection positions', async () => {
    const input = { ...draft(), showroomId: other.showroomId };
    const responses = await Promise.all([post(input).expect(201), post(input).expect(201)]);
    const ids = responses.map(({ body }) => (body as Schema<'MyProduct'>).id);
    for (const { body } of responses) {
      expect(body).toMatchObject({ status: 'DRAFT', version: 1, batchCount: 0, images: [] });
      expect(body).not.toHaveProperty('referencePrice');
    }
    const rows = await prisma.product.findMany({
      where: { id: { in: ids } },
      orderBy: { collectionOrder: 'asc' },
    });
    expect(rows).toMatchObject([
      {
        showroomId: artisan.showroomId,
        collectionOrder: 1,
        nameNormalized: 'quat do chang son',
        publishedAt: null,
      },
      {
        showroomId: artisan.showroomId,
        collectionOrder: 2,
        nameNormalized: 'quat do chang son',
        publishedAt: null,
      },
    ]);
  });

  it('creates a public product and returns its images in order on detail', async () => {
    const images = [{ ...(await createImage()), alt: 'Mặt trước' }, await createImage()];
    const res = await post({ ...draft(), status: 'PUBLIC', referencePrice: 35000, images }).expect(
      201,
    );
    const product = res.body as Schema<'MyProduct'>;
    const detail = await get(product.id).expect(200);
    expect(detail.body).toEqual(product);
    expect(product.images.map(({ id }) => id)).toEqual(images.map(({ mediaId }) => mediaId));
    expect(product.images[0]?.alt).toBe('Mặt trước');
    const row = await prisma.product.findUniqueOrThrow({ where: { id: product.id } });
    expect(row.publishedAt).toBeInstanceOf(Date);
  });

  it('returns field errors when create is missing status or has an invalid or missing public price', async () => {
    for (const [input, field] of [
      [{ name: draft().name, categoryId }, 'status'],
      [{ ...draft(), status: 'PUBLIC' }, 'referencePrice'],
      [{ ...draft(), status: 'PUBLIC', referencePrice: 0 }, 'referencePrice'],
    ] as const) {
      const res = await post(input).expect(400);
      expect(res.body).toMatchObject({ code: 'ERR-PROD-01' });
      expect(res.body.details.fields).toContainEqual(expect.objectContaining({ field }));
    }
  });

  it('rejects missing photos, unavailable categories, too many photos and mismatched media on create', async () => {
    const cases = [
      [{ status: 'PUBLIC', referencePrice: 35000 }, 'ERR-PROD-02'],
      [{ categoryId: randomUUID() }, 'ERR-PROD-05'],
      [{ categoryId: hiddenCategoryId }, 'ERR-PROD-05'],
      [{ images: Array.from({ length: 11 }, () => ({ mediaId: randomUUID() })) }, 'ERR-PROD-06'],
      [{ images: [await createImage(other.id)] }, 'ERR-MEDIA-10'],
    ] as const;
    for (const [overrides, code] of cases) {
      const res = await post({ ...draft(), ...overrides }).expect(400);
      expect(res.body.code).toBe(code);
    }
  });

  it('edits, publishes, hides and republishes while preserving the first publication time', async () => {
    const firstImage = await createImage();
    const secondImage = await createImage();
    const draftProduct = await createDraft({
      description: 'Old',
      material: 'Giấy',
      images: [firstImage],
    });
    const { id, version } = draftProduct;
    const published = await patch(id, {
      version,
      name: 'Quạt Đỏ',
      description: null,
      status: 'PUBLIC',
      referencePrice: 35000,
      images: [secondImage, firstImage],
    }).expect(200);
    expect(published.body).toMatchObject({
      name: 'Quạt Đỏ',
      material: 'Giấy',
      status: 'PUBLIC',
      version: version + 1,
    });
    expect(published.body).not.toHaveProperty('description');
    expect((published.body as Schema<'MyProduct'>).images.map((image) => image.id)).toEqual([
      secondImage.mediaId,
      firstImage.mediaId,
    ]);
    const row = await prisma.product.update({ where: { id }, data: { featuredOrder: 1 } });
    expect(row.publishedAt).toBeInstanceOf(Date);
    expect(row.nameNormalized).toBe('quat do');

    const hidden = await patch(id, {
      version: version + 1,
      status: 'HIDDEN',
      referencePrice: null,
    }).expect(200);
    expect(hidden.body).toMatchObject({ status: 'HIDDEN', version: version + 2 });
    expect(hidden.body).not.toHaveProperty('referencePrice');
    expect((await get(id).expect(200)).body).toEqual(hidden.body);
    expect(await prisma.product.findUniqueOrThrow({ where: { id } })).toMatchObject({
      featuredOrder: null,
    });

    await patch(id, {
      version: version + 2,
      status: 'PUBLIC',
      referencePrice: 35000,
      images: [secondImage],
    }).expect(200);
    expect(await prisma.product.findUniqueOrThrow({ where: { id } })).toMatchObject({
      version: version + 3,
      publishedAt: row.publishedAt,
    });
    expect(
      await prisma.mediaAsset.findUniqueOrThrow({ where: { id: firstImage.mediaId } }),
    ).toMatchObject({
      attachedAt: null,
    });
  });

  it('rejects invalid product updates and rolls back image and version changes', async () => {
    const publicProduct = await createDraft({
      status: 'PUBLIC',
      referencePrice: 35000,
      images: [await createImage()],
    });
    const { id, version } = publicProduct;
    const cases = [
      [{ version: version - 1 }, 409, 'ERR-SYS-04'],
      [{ status: 'DRAFT' }, 409, 'ERR-PROD-09'],
      [{ categoryId: hiddenCategoryId }, 400, 'ERR-PROD-05'],
      [{ referencePrice: null }, 400, 'ERR-PROD-01'],
      [{ images: [] }, 400, 'ERR-PROD-02'],
      [
        { images: Array.from({ length: 11 }, () => ({ mediaId: randomUUID() })) },
        400,
        'ERR-PROD-06',
      ],
      [{ images: [{ mediaId: randomUUID() }] }, 400, 'ERR-MEDIA-10'],
    ] as const;
    for (const [overrides, status, code] of cases) {
      const res = await patch(id, { version, ...overrides }).expect(status);
      expect(res.body.code).toBe(code);
      if (code === 'ERR-PROD-09') {
        // Tham số tiếng Việt phải được điền, không còn {…} trong thông điệp
        expect(res.body.message).toBe('Không thể chuyển sản phẩm từ Công khai sang Nháp.');
      }
      if (code === 'ERR-PROD-01') {
        expect(res.body.details.fields).toContainEqual(
          expect.objectContaining({ field: 'referencePrice' }),
        );
      }
    }
    expect((await get(id).expect(200)).body).toEqual(publicProduct);
  });

  it('allows one concurrent update of a version', async () => {
    const { id, version } = await createDraft();
    const results = await Promise.all([
      patch(id, { version, name: 'Quạt giấy' }),
      patch(id, { version, name: 'Quạt lụa' }),
    ]);
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    expect(results.find((res) => res.status === 409)?.body.code).toBe('ERR-SYS-04');
    expect(await prisma.product.findUniqueOrThrow({ where: { id } })).toMatchObject({
      version: version + 1,
    });
  });

  it('returns the same 404 for foreign, missing or malformed product ids', async () => {
    const { id, version } = await createDraft();
    for (const productId of [id, randomUUID(), 'malformed']) {
      const results = await Promise.all([
        get(productId, other.token).expect(404),
        patch(productId, { version }, other.token).expect(404),
        remove(productId, other.token).expect(404),
      ]);
      for (const res of results) expect(res.body.code).toBe('ERR-PROD-04');
    }
  });

  it('lists only owned products with filters, fixed pagination, batch counts and thumbnails', async () => {
    const owner = await createArtisan();
    const showroomId = owner.showroomId!;
    const images = [await createImage(owner.id), await createImage(owner.id)];
    const created = await post(
      { ...draft(), status: 'PUBLIC', referencePrice: 35000, images },
      owner.token,
    ).expect(201);
    const { id } = created.body as Schema<'MyProduct'>;
    await prisma.batch.create({
      data: {
        productId: id,
        showroomId,
        code: randomBytes(8).toString('hex'),
        quantity: 5,
        startDate: new Date(),
      },
    });
    await prisma.product.createMany({
      data: Array.from({ length: 24 }, (_, index) => ({
        showroomId,
        categoryId,
        name: `Draft ${index}`,
        nameNormalized: `draft ${index}`,
        updatedAt: new Date(Date.UTC(2020, 0, index + 1)),
      })),
    });
    const list = (query: object) =>
      request(app).get(path).auth(owner.token, { type: 'bearer' }).query(query).expect(200);
    const first = await list({ status: 'invalid', page: 'invalid' });
    expect(first.body.meta).toEqual({ page: 1, pageSize: 24, total: 25 });
    expect(first.body.items).toHaveLength(24);
    expect(first.body.items[0]).toMatchObject({
      id,
      batchCount: 1,
      thumbnail: { id: images[0]?.mediaId },
    });
    expect(first.body.items[1].name).toBe('Draft 23');
    expect((await list({ page: 2 })).body.items).toMatchObject([
      { name: 'Draft 0', status: 'DRAFT' },
    ]);
    const filtered = await list({ status: 'DRAFT' });
    expect(filtered.body.meta.total).toBe(24);
    expect(
      filtered.body.items.every(({ status }: Schema<'MyProductListItem'>) => status === 'DRAFT'),
    ).toBe(true);
  });

  it('blocks deletion when a batch exists', async () => {
    const { id, version } = await createDraft({
      status: 'PUBLIC',
      referencePrice: 35000,
      images: [await createImage()],
    });
    await prisma.batch.create({
      data: {
        productId: id,
        showroomId: artisan.showroomId!,
        code: randomBytes(8).toString('hex'),
        quantity: 5,
        startDate: new Date(),
      },
    });
    const result = await remove(id).expect(409);
    expect(result.body.code).toBe('ERR-PROD-03');
    expect((await get(id).expect(200)).body).toMatchObject({ id, version, batchCount: 1 });
  });

  it('deletes an unbatched product, detaches its images and preserves the RFQ reference name', async () => {
    const buyer = await createUser('BUYER');
    const image = await createImage();
    const { id, name } = await createDraft({ images: [image] });
    const rfq = await prisma.quoteRequest.create({
      data: {
        buyerId: buyer.id,
        title: 'Product test RFQ',
        referenceProductId: id,
        referenceProductName: name,
      },
    });
    await remove(id.toUpperCase()).expect(204);
    expect(await prisma.product.findUnique({ where: { id } })).toBeNull();
    expect(
      await prisma.mediaAttachment.count({ where: { ownerType: 'PRODUCT', ownerId: id } }),
    ).toBe(0);
    expect(
      await prisma.mediaAsset.findUniqueOrThrow({ where: { id: image.mediaId } }),
    ).toMatchObject({
      attachedAt: null,
    });
    expect(await prisma.quoteRequest.findUniqueOrThrow({ where: { id: rfq.id } })).toMatchObject({
      referenceProductId: null,
      referenceProductName: name,
    });
  });
});
