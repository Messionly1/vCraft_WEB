import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import type { ArtisanProfileStatus, MediaContext, ProductStatus, Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import type { Schema } from '../../contract';
import { prisma } from '../../shared/db/prisma';
import { withTx } from '../../shared/db/tx';
import { redis } from '../../shared/redis/client';
import { addDays, vnDate } from '../../shared/time/vn';
import * as codes from './batch.code';
import { batchNotFoundError, getBatchRefs, lockBatchForShowroom, lockOwnedBatch } from './index';

const app = createApp();
const path = '/api/v1/me/batches';
const userIds: string[] = [];
let dbUp = false;
let artisan: Awaited<ReturnType<typeof createArtisan>>;
let other: Awaited<ReturnType<typeof createArtisan>>;
let buyer: Awaited<ReturnType<typeof createUser>>;
let pending: Awaited<ReturnType<typeof createUser>>;
let categoryId: string | undefined;
let stage: { id: string; name: string } | undefined;
let publicProduct: Awaited<ReturnType<typeof createProduct>>;

async function createUser(role: Role) {
  const { id } = await prisma.user.create({
    data: {
      role,
      email: `${randomUUID()}@example.test`,
      displayName: 'Batch test',
      passwordHash: 'unused',
    },
  });
  userIds.push(id);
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

async function createArtisan(status: ArtisanProfileStatus = 'APPROVED') {
  const user = await createUser('ARTISAN');
  await prisma.artisanProfile.create({
    data: {
      userId: user.id,
      status,
      ownerName: 'Batch test',
      nationalId: '000000000001',
      phone: '0900000000',
      workshopAddress: 'Chàng Sơn',
    },
  });
  const { id: showroomId } = await prisma.showroom.create({
    data: { ownerId: user.id, name: 'Batch showroom', contactPhone: '0900000000' },
  });
  return { ...user, showroomId };
}

function createProduct(showroomId: string, status: ProductStatus) {
  return prisma.product.create({
    data: {
      showroomId,
      categoryId: categoryId!,
      name: 'Quạt giấy',
      nameNormalized: 'quat giay',
      referencePrice: 35000,
      status,
    },
  });
}

async function createImage(uploaderId = artisan.id, context: MediaContext = 'MILESTONE') {
  const { id: mediaId } = await prisma.mediaAsset.create({
    data: {
      uploaderId,
      context,
      visibility: 'PUBLIC',
      originalName: 'fan.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 100,
      storageKey: `2026/11/${randomUUID()}`,
    },
  });
  return { mediaId };
}

async function linkAllotment(batchId: string, artisanId: string, title: string) {
  return withTx(async (tx) => {
    const { id: quoteRequestId } = await tx.quoteRequest.create({
      data: { buyerId: buyer.id, title },
    });
    const { id: bidId } = await tx.bid.create({ data: { quoteRequestId, artisanId } });
    const terms = {
      quantity: 12,
      unitPrice: 35000,
      completionDate: new Date('2026-11-20T00:00:00Z'),
    };
    await tx.bidVersion.create({ data: { bidId, versionNo: 1, ...terms } });
    const allotment = await tx.allotment.create({
      data: {
        quoteRequestId,
        bidId,
        artisanId,
        bidVersionNo: 1,
        quantity: terms.quantity,
        unitPrice: terms.unitPrice,
        committedDate: terms.completionDate,
      },
    });
    await tx.allotmentBatch.create({ data: { batchId, allotmentId: allotment.id } });
    return allotment;
  });
}

function batchInput(overrides: Partial<Schema<'BatchInput'>> = {}): Schema<'BatchInput'> {
  return { productId: publicProduct.id, quantity: 200, startDate: vnDate(), ...overrides };
}

function milestoneInput(images: Schema<'MediaInput'>[], performedDate = vnDate()) {
  return { stageName: 'Chẻ nan', performedDate, description: 'Chuẩn bị nan quạt', images };
}

const post = (body: object, token = artisan.token) =>
  request(app).post(path).auth(token, { type: 'bearer' }).send(body);
const get = (id: string, token = artisan.token) =>
  request(app).get(`${path}/${id}`).auth(token, { type: 'bearer' });
const patch = (id: string, body: object, token = artisan.token) =>
  request(app).patch(`${path}/${id}`).auth(token, { type: 'bearer' }).send(body);
const remove = (id: string, token = artisan.token) =>
  request(app).delete(`${path}/${id}`).auth(token, { type: 'bearer' });
const add = (id: string, body: object, token = artisan.token) =>
  request(app).post(`${path}/${id}/milestones`).auth(token, { type: 'bearer' }).send(body);
const edit = (id: string, milestoneId: string, body: object, token = artisan.token) =>
  request(app)
    .patch(`${path}/${id}/milestones/${milestoneId}`)
    .auth(token, { type: 'bearer' })
    .send(body);
const removeMilestone = (id: string, milestoneId: string, token = artisan.token) =>
  request(app).delete(`${path}/${id}/milestones/${milestoneId}`).auth(token, { type: 'bearer' });
const complete = (id: string, token = artisan.token) =>
  request(app).post(`${path}/${id}/complete`).auth(token, { type: 'bearer' });

async function createBatch(overrides: Partial<Schema<'BatchInput'>> = {}, token = artisan.token) {
  return (await post(batchInput(overrides), token).expect(201)).body as Schema<'MyBatchDetail'>;
}

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  if (!dbUp) return;
  artisan = await createArtisan();
  other = await createArtisan();
  pending = await createArtisan('PENDING');
  buyer = await createUser('BUYER');
  const fixtures = await prisma.category.create({
    data: { name: `Batch test ${randomUUID()}`, sortOrder: 999 },
  });
  categoryId = fixtures.id;
  stage = await prisma.processStage.create({
    data: { name: `Stage ${randomUUID()}`, sortOrder: randomInt(10_000, 1_000_000) },
  });
  publicProduct = await createProduct(artisan.showroomId, 'PUBLIC');
});

afterAll(async () => {
  try {
    if (userIds.length > 0) {
      const ownedUsers = { in: userIds };
      const ownedBatches = { showroom: { ownerId: ownedUsers } };
      const milestones = await prisma.batchMilestone.findMany({
        where: { batch: ownedBatches },
        select: { id: true },
      });
      await prisma.mediaAttachment.deleteMany({
        where: { ownerType: 'MILESTONE', ownerId: { in: milestones.map(({ id }) => id) } },
      });
      await prisma.allotmentBatch.deleteMany({ where: { batch: ownedBatches } });
      await prisma.batchMilestone.deleteMany({ where: { batch: ownedBatches } });
      await prisma.batch.deleteMany({ where: ownedBatches });
      await prisma.allotment.deleteMany({ where: { quoteRequest: { buyerId: ownedUsers } } });
      await prisma.bidVersion.deleteMany({
        where: { bid: { quoteRequest: { buyerId: ownedUsers } } },
      });
      await prisma.bid.deleteMany({ where: { quoteRequest: { buyerId: ownedUsers } } });
      await prisma.quoteRequest.deleteMany({ where: { buyerId: ownedUsers } });
      await prisma.product.deleteMany({ where: { showroom: { ownerId: ownedUsers } } });
      await prisma.showroom.deleteMany({ where: { ownerId: ownedUsers } });
      await prisma.mediaAsset.deleteMany({ where: { uploaderId: ownedUsers } });
      await prisma.user.deleteMany({ where: { id: ownedUsers } });
    }
    if (categoryId) await prisma.category.delete({ where: { id: categoryId } });
    if (stage) await prisma.processStage.delete({ where: { id: stage.id } });
  } finally {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  }
});

it('authenticates before validating a batch request', async () => {
  const res = await request(app).patch(`${path}/malformed`).send({}).expect(401);
  expect(res.body.code).toBe('ERR-AUTH-01');
});

describe('artisan batches', () => {
  beforeEach(({ skip }) => {
    if (!dbUp) skip('PostgreSQL is unavailable');
  });

  it('requires the artisan role and approved profile', async () => {
    for (const { token } of [buyer, pending]) {
      expect((await patch('malformed', {}, token).expect(403)).body.code).toBe('ERR-AUTH-03');
    }
  });

  it('creates distinct batches for public and hidden products with their QR URLs (L1)', async () => {
    const hidden = await createProduct(artisan.showroomId, 'HIDDEN');
    const [first, second, third] = await Promise.all([
      createBatch(),
      createBatch({ productId: hidden.id, note: 'Ghi chú lô', quantity: 1_000_000 }),
      createBatch(),
    ]);
    expect(new Set([first.code, second.code, third.code]).size).toBe(3);
    expect(first).toMatchObject({
      product: { id: publicProduct.id, name: publicProduct.name },
      quantity: 200,
      startDate: vnDate(),
      status: 'IN_PRODUCTION',
      milestones: [],
      allotments: [],
      version: 1,
    });
    expect(first.code).toMatch(/^CS-[2-9A-HJKMNP-Z]{5}-[2-9A-HJKMNP-Z]{5}$/);
    expect(first.publicUrl).toBe(`${env.PUBLIC_BASE_URL.replace(/\/+$/, '')}/lo/${first.code}`);
    expect(first).not.toHaveProperty('note');
    expect(first).not.toHaveProperty('completedDate');
    expect(second).toMatchObject({
      product: { id: hidden.id },
      note: 'Ghi chú lô',
      quantity: 1_000_000,
    });
  });

  it('rejects invalid quantities, dates and unavailable products', async () => {
    const draft = await createProduct(artisan.showroomId, 'DRAFT');
    const foreign = await createProduct(other.showroomId, 'PUBLIC');
    const cases: [Partial<Schema<'BatchInput'>>, string][] = [
      [{ quantity: 0 }, 'ERR-BATCH-01'],
      [{ quantity: 1_000_001 }, 'ERR-BATCH-01'],
      [{ quantity: 1.5 }, 'ERR-BATCH-01'],
      [{ startDate: addDays(vnDate(), 1) }, 'ERR-BATCH-02'],
      [{ startDate: '2026-02-30' }, 'ERR-BATCH-02'],
      [{ productId: draft.id }, 'ERR-BATCH-11'],
      [{ productId: foreign.id }, 'ERR-BATCH-11'],
      [{ productId: randomUUID() }, 'ERR-BATCH-11'],
    ];
    for (const [input, code] of cases) {
      expect((await post(batchInput(input)).expect(400)).body.code).toBe(code);
    }
  });

  it('retries a PostgreSQL batch code collision with a new code', async () => {
    const existing = await createBatch();
    const replacement = codes.generateBatchCode();
    const generate = vi
      .spyOn(codes, 'generateBatchCode')
      .mockReturnValueOnce(existing.code)
      .mockReturnValueOnce(replacement);
    try {
      const created = await createBatch();
      expect(created.code).toBe(replacement);
      expect(generate).toHaveBeenCalledTimes(2);
      expect((await get(existing.id).expect(200)).body).toEqual(existing);
    } finally {
      generate.mockRestore();
    }
  });

  it('edits only mutable fields and rejects stale versions (L2)', async () => {
    const eligible = await createProduct(artisan.showroomId, 'PUBLIC');
    const batch = await createBatch({ productId: eligible.id, note: 'Ghi chú lô' });
    await prisma.product.update({ where: { id: batch.product.id }, data: { status: 'HIDDEN' } });
    const { id, code, product, publicUrl, version } = batch;
    const startDate = addDays(batch.startDate, -1);
    const updated = await patch(id, {
      version,
      quantity: 250,
      startDate,
      note: null,
      code: 'changed',
      productId: randomUUID(),
      publicUrl: 'https://example.test',
    }).expect(200);
    expect(updated.body).toMatchObject({
      id,
      code,
      product,
      publicUrl,
      quantity: 250,
      startDate,
      version: version + 1,
    });
    expect(updated.body).not.toHaveProperty('note');
    expect((await patch(id, { version }).expect(409)).body.code).toBe('ERR-SYS-04');
    expect((await patch(id, { version: version + 1, quantity: 0 }).expect(400)).body.code).toBe(
      'ERR-BATCH-01',
    );
    expect(
      (await patch(id, { version: version + 1, startDate: addDays(vnDate(), 1) }).expect(400)).body
        .code,
    ).toBe('ERR-BATCH-02');
    // note / version không có mã riêng: giữ ERR-BATCH-01 nhưng không báo sai về số lượng
    for (const body of [{ version: version + 1, note: 'x'.repeat(501) }, { version: 'v' }]) {
      const rejected = (await patch(id, body).expect(400)).body;
      expect(rejected.code).toBe('ERR-BATCH-01');
      expect(rejected.message).not.toMatch(/Số lượng/);
    }
  });

  it('adds, orders, edits and removes milestones and their photo attachments (L2)', async () => {
    const { id } = await createBatch();
    const [first, second, third] = await Promise.all([createImage(), createImage(), createImage()]);
    const today = vnDate();
    const dayBefore = addDays(today, -1);
    const { stageName: _stageName, ...sample } = milestoneInput(
      [second, { ...first, alt: 'Nan quạt' }],
      today,
    );
    const latest = (await add(id, { ...sample, stageId: stage!.id }).expect(201))
      .body as Schema<'Milestone'>;
    expect(latest).toMatchObject({
      stageId: stage!.id,
      stageName: stage!.name,
      images: [{ id: second.mediaId }, { id: first.mediaId, alt: 'Nan quạt' }],
    });
    const early = (await add(id, milestoneInput([third], dayBefore)).expect(201))
      .body as Schema<'Milestone'>;
    const sameDay = (await add(id, milestoneInput([third], today)).expect(201))
      .body as Schema<'Milestone'>;
    const ordered = (await get(id).expect(200)).body as Schema<'MyBatchDetail'>;
    expect(ordered.milestones).toEqual([early, latest, sameDay]);
    expect(early).not.toHaveProperty('stageId');

    const changed = await edit(id, latest.id, {
      ...milestoneInput([first], dayBefore),
      stageId: stage!.id,
      stageName: '  Chẻ nan  ',
      description: '  Chuẩn bị nan quạt  ',
    }).expect(200);
    expect(changed.body).toMatchObject({
      id: latest.id,
      stageName: 'Chẻ nan',
      performedDate: dayBefore,
      description: 'Chuẩn bị nan quạt',
      images: [{ id: first.mediaId }],
    });
    expect(changed.body).not.toHaveProperty('stageId');
    expect((await get(id).expect(200)).body.milestones).toContainEqual(changed.body);
    expect(await prisma.mediaAsset.findUnique({ where: { id: second.mediaId } })).toMatchObject({
      attachedAt: null,
    });

    await removeMilestone(id, latest.id).expect(204);
    expect(
      await prisma.mediaAttachment.count({ where: { ownerType: 'MILESTONE', ownerId: latest.id } }),
    ).toBe(0);
    expect(await prisma.mediaAsset.findUnique({ where: { id: first.mediaId } })).toMatchObject({
      attachedAt: null,
    });
    expect((await get(id).expect(200)).body.milestones).toEqual([early, sameDay]);
  });

  it('returns the milestone validation codes and rolls back a failed attachment', async () => {
    const { id } = await createBatch();
    const image = await createImage();
    const original = milestoneInput([image]);
    const invalid: [object, string][] = [
      [{ ...original, performedDate: addDays(vnDate(), 1) }, 'ERR-BATCH-04'],
      [{ ...original, images: Array(11).fill(image) }, 'ERR-BATCH-05'],
      [{ ...original, description: 'Too short' }, 'ERR-BATCH-05'],
      [{ ...original, description: ' '.repeat(10) }, 'ERR-BATCH-05'],
      [{ ...original, description: 'a'.repeat(1001) }, 'ERR-BATCH-05'],
      [{ ...original, stageName: 'a' }, 'ERR-BATCH-05'],
      [{ ...original, stageName: '  ' }, 'ERR-BATCH-05'],
      [{ ...original, stageName: undefined }, 'ERR-BATCH-05'],
      [{ ...original, stageName: undefined, stageId: randomUUID() }, 'ERR-BATCH-05'],
      [{ ...original, images: [await createImage(other.id)] }, 'ERR-MEDIA-10'],
      [{ ...original, images: [await createImage(artisan.id, 'PRODUCT')] }, 'ERR-MEDIA-10'],
    ];
    for (const [body, code] of invalid) {
      expect((await add(id, body).expect(400)).body.code).toBe(code);
    }
    expect((await get(id).expect(200)).body.milestones).toEqual([]);
    const saved = (await add(id, original).expect(201)).body as Schema<'Milestone'>;
    const invalidImages = [
      { images: undefined, code: 'ERR-BATCH-03', field: 'images' },
      { images: [], code: 'ERR-BATCH-03', field: 'images' },
      { images: {}, code: 'ERR-MEDIA-10', field: 'images' },
      { images: [{ mediaId: 'invalid' }], code: 'ERR-MEDIA-10', field: 'images[0].mediaId' },
      {
        images: [{ ...image, alt: 'a'.repeat(151) }],
        code: 'ERR-MEDIA-10',
        field: 'images[0].alt',
      },
    ];
    for (const { images, code, field } of invalidImages) {
      const body = { ...original, images };
      const expected = { code, details: { fields: [expect.objectContaining({ field })] } };
      expect((await add(id, body).expect(400)).body).toMatchObject(expected);
      expect((await edit(id, saved.id, body).expect(400)).body).toMatchObject(expected);
    }
    expect((await edit(id, saved.id, invalid.at(-1)![0]).expect(400)).body.code).toBe(
      'ERR-MEDIA-10',
    );
    expect((await get(id).expect(200)).body.milestones).toEqual([saved]);
  });

  it('returns only milestone images in both write and read responses', async () => {
    const { id, version } = await createBatch();
    const [image, document] = await Promise.all([createImage(), createImage()]);
    await add(id, milestoneInput([image, document])).expect(201);
    await prisma.mediaAsset.update({ where: { id: document.mediaId }, data: { kind: 'PDF' } });

    const updated = (await patch(id, { version, note: 'Updated note' }).expect(200))
      .body as Schema<'MyBatchDetail'>;
    expect(updated.milestones[0]?.images).toMatchObject([{ id: image.mediaId }]);
    expect((await get(id).expect(200)).body.milestones).toEqual(updated.milestones);
  });

  it('completes a batch with milestones and freezes its info and log (L3)', async () => {
    const { id, publicUrl } = await createBatch();
    expect((await complete(id).expect(409)).body.code).toBe('ERR-BATCH-07');
    const body = milestoneInput([await createImage()]);
    const saved = (await add(id, body).expect(201)).body as Schema<'Milestone'>;
    const completed = await complete(id).expect(200);
    expect(completed.body).toMatchObject({
      status: 'COMPLETED',
      publicUrl,
      completedDate: vnDate(),
      milestones: [saved],
    });
    const attempts = [
      patch(id, { version: completed.body.version }),
      add(id, body),
      edit(id, saved.id, body),
      removeMilestone(id, saved.id),
      complete(id),
    ];
    for (const attempt of attempts) {
      expect((await attempt.expect(409)).body.code).toBe('ERR-BATCH-06');
    }
    expect((await get(id).expect(200)).body).toEqual(completed.body);
  });

  it('deletes an unused batch and refuses batches with milestones or allotments (L5)', async () => {
    const unused = await createBatch();
    await remove(unused.id).expect(204);
    expect((await get(unused.id).expect(404)).body.code).toBe('ERR-BATCH-09');

    const logged = await createBatch();
    await add(logged.id, milestoneInput([await createImage()])).expect(201);
    expect((await remove(logged.id).expect(409)).body.code).toBe('ERR-BATCH-08');

    const linked = await createBatch();
    const own = await linkAllotment(linked.id, artisan.id, 'Own lot');
    await linkAllotment(linked.id, other.id, 'Other lot');
    expect((await remove(linked.id).expect(409)).body.code).toBe('ERR-BATCH-08');
    expect((await get(linked.id).expect(200)).body.allotments).toEqual([
      { allotmentId: own.id, quoteRequestTitle: 'Own lot', status: own.status },
    ]);
  });

  it('returns 404 for missing, malformed and foreign batch or milestone IDs', async () => {
    const { id, version } = await createBatch();
    const another = await createBatch();
    const body = milestoneInput([await createImage()]);
    const milestone = (await add(another.id, body).expect(201)).body as Schema<'Milestone'>;
    for (const [batchId, token] of [
      [id, other.token],
      [randomUUID(), artisan.token],
      ['malformed', artisan.token],
    ] as const) {
      const responses = await Promise.all([
        get(batchId, token).expect(404),
        patch(batchId, { version }, token).expect(404),
        remove(batchId, token).expect(404),
        add(batchId, body, token).expect(404),
        complete(batchId, token).expect(404),
      ]);
      for (const response of responses) expect(response.body.code).toBe('ERR-BATCH-09');
    }
    for (const [batchId, milestoneId, token] of [
      [id, milestone.id, artisan.token],
      [id, randomUUID(), artisan.token],
      [id, 'malformed', artisan.token],
      [another.id, milestone.id, other.token],
    ] as const) {
      expect((await edit(batchId, milestoneId, body, token).expect(404)).body.code).toBe(
        'ERR-BATCH-09',
      );
      expect((await removeMilestone(batchId, milestoneId, token).expect(404)).body.code).toBe(
        'ERR-BATCH-09',
      );
    }
  });

  it('lists only owned batches, newest first, using 20 items per page and lenient filters', async () => {
    const owner = await createArtisan();
    const product = await createProduct(owner.showroomId, 'PUBLIC');
    const secondProduct = await createProduct(owner.showroomId, 'HIDDEN');
    const logged = await createBatch({ productId: secondProduct.id }, owner.token);
    await add(logged.id, milestoneInput([await createImage(owner.id)]), owner.token).expect(201);
    await complete(logged.id, owner.token).expect(200);
    await linkAllotment(logged.id, owner.id, 'A linked lot');
    await prisma.batch.createMany({
      data: Array.from({ length: 20 }, (_, index) => ({
        productId: product.id,
        showroomId: owner.showroomId,
        quantity: index + 1,
        code: `CS-${randomBytes(6).toString('hex')}`,
        startDate: new Date('2024-01-01T00:00:00Z'),
        createdAt: new Date(Date.UTC(2024, 0, index + 1)),
      })),
    });
    const list = (query: object) =>
      request(app).get(path).auth(owner.token, { type: 'bearer' }).query(query).expect(200);
    const first = await list({ productId: 'invalid', status: 'invalid', page: 'bad' });
    expect(first.body.meta).toEqual({ page: 1, pageSize: 20, total: 21 });
    expect(first.body.items).toHaveLength(20);
    expect(first.body.items[0]).toMatchObject({
      id: logged.id,
      product: { id: secondProduct.id },
      status: 'COMPLETED',
      milestoneCount: 1,
      isLinkedToAllotment: true,
    });
    expect(first.body.items[1]).toMatchObject({
      quantity: 20,
      milestoneCount: 0,
      isLinkedToAllotment: false,
    });
    expect((await list({ page: 2 })).body.items).toMatchObject([{ quantity: 1 }]);
    expect((await list({ status: 'COMPLETED' })).body.items).toMatchObject([{ id: logged.id }]);
    expect((await list({ productId: product.id })).body.meta.total).toBe(20);
    expect((await list({ productId: publicProduct.id })).body.items).toEqual([]);
  });

  it('provides RFQ batch references only for existing or owned rows as appropriate', async () => {
    const first = await createBatch();
    const second = await createBatch();
    const expected = {
      id: first.id,
      code: first.code,
      productName: first.product.name,
      status: first.status,
      publicUrl: first.publicUrl,
    };
    const refs = await getBatchRefs([first.id, second.id, randomUUID(), 'malformed']);
    expect(refs.size).toBe(2);
    expect(refs.get(first.id)).toEqual(expected);
    expect(refs.get(second.id)?.code).toBe(second.code);
    const load = (id: string, showroomId: string) =>
      withTx((tx) => lockOwnedBatch(tx, id, showroomId));
    await expect(load(first.id, artisan.showroomId)).resolves.toEqual(expected);
    await expect(load(first.id, other.showroomId)).resolves.toBeNull();
    await expect(load('malformed', artisan.showroomId)).resolves.toBeNull();

    const lock = (id: string, showroomId: string) =>
      withTx((tx) => lockBatchForShowroom(tx, id, showroomId));
    await expect(lock(first.id, artisan.showroomId)).resolves.toEqual({
      kind: 'owned',
      batch: expected,
    });
    await expect(lock(first.id, other.showroomId)).resolves.toEqual({ kind: 'notOwned' });
    await expect(lock(first.id, '')).resolves.toEqual({ kind: 'notOwned' });
    await expect(lock(randomUUID(), artisan.showroomId)).resolves.toEqual({ kind: 'notFound' });
    await expect(lock('malformed', artisan.showroomId)).resolves.toEqual({ kind: 'notFound' });
    expect(batchNotFoundError()).toMatchObject({
      code: 'ERR-BATCH-09',
      status: 404,
      message: 'Không tìm thấy lô.',
    });
  });

  it('serializes completion and milestone creation', async () => {
    const { id } = await createBatch();
    const initial = (await add(id, milestoneInput([await createImage()])).expect(201))
      .body as Schema<'Milestone'>;
    const image = await createImage();
    const [closed, added] = await Promise.all([complete(id), add(id, milestoneInput([image]))]);
    expect(closed.status).toBe(200);

    const final = (await get(id).expect(200)).body as Schema<'MyBatchDetail'>;
    expect(final.status).toBe('COMPLETED');
    if (added.status === 201) {
      expect(final.milestones).toEqual(expect.arrayContaining([initial, added.body]));
      expect(final.milestones).toHaveLength(2);
      expect(closed.body.milestones).toEqual(final.milestones);
    } else {
      expect(added.status).toBe(409);
      expect(added.body.code).toBe('ERR-BATCH-06');
      expect(final.milestones).toEqual([initial]);
      expect(await prisma.mediaAsset.findUnique({ where: { id: image.mediaId } })).toMatchObject({
        attachedAt: null,
      });
    }
  });

  it('serializes deletion and milestone creation', async () => {
    const { id } = await createBatch();
    const image = await createImage();
    const [deleted, added] = await Promise.all([remove(id), add(id, milestoneInput([image]))]);

    if (deleted.status === 204) {
      expect(added.status).toBe(404);
      expect(added.body.code).toBe('ERR-BATCH-09');
      expect((await get(id).expect(404)).body.code).toBe('ERR-BATCH-09');
      expect(await prisma.mediaAsset.findUnique({ where: { id: image.mediaId } })).toMatchObject({
        attachedAt: null,
      });
    } else {
      expect(deleted.status).toBe(409);
      expect(deleted.body.code).toBe('ERR-BATCH-08');
      expect(added.status).toBe(201);
      expect((await get(id).expect(200)).body.milestones).toEqual([added.body]);
    }
  });
});
