import { randomBytes, randomUUID } from 'node:crypto';
import type { MediaContext, ProductStatus, Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import type { Schema } from '../../contract';
import { prisma } from '../../shared/db/prisma';
import { withTx } from '../../shared/db/tx';
import { redis } from '../../shared/redis/client';
import { addDays, vnDate } from '../../shared/time/vn';

const app = createApp();
const path = '/api/v1/me/batches';
const userIds: string[] = [];
let dbUp = false;
let artisan: Awaited<ReturnType<typeof createArtisan>>;
let other: Awaited<ReturnType<typeof createArtisan>>;
let buyer: Awaited<ReturnType<typeof createUser>>;
let categoryId: string | undefined;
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

async function createArtisan() {
  const user = await createUser('ARTISAN');
  await prisma.artisanProfile.create({
    data: {
      userId: user.id,
      status: 'APPROVED',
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

async function createBatch(overrides: Partial<Schema<'BatchInput'>> = {}) {
  return (await post(batchInput(overrides)).expect(201)).body as Schema<'MyBatchDetail'>;
}

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  if (!dbUp) return;
  artisan = await createArtisan();
  other = await createArtisan();
  buyer = await createUser('BUYER');
  const fixtures = await prisma.category.create({
    data: { name: `Batch test ${randomUUID()}`, sortOrder: 999 },
  });
  categoryId = fixtures.id;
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
  } finally {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  }
});

beforeEach(({ skip }) => {
  if (!dbUp) skip('PostgreSQL is unavailable');
});

function batchRow(id: string) {
  return prisma.batch.findUnique({
    where: { id },
    include: {
      milestones: { orderBy: { id: 'asc' } },
      allotments: { orderBy: { allotmentId: 'asc' } },
    },
  });
}

async function snapshot(id: string) {
  const [batch, media] = await Promise.all([
    batchRow(id),
    prisma.mediaAsset.findMany({
      where: { uploaderId: { in: [artisan.id, other.id] } },
      orderBy: { id: 'asc' },
      include: { attachments: { orderBy: { id: 'asc' } } },
    }),
  ]);
  return { batch, media };
}

async function rejectsWithoutChanges(
  id: string,
  send: () => ReturnType<typeof post>,
  status: number,
  code: string,
) {
  const before = await snapshot(id);
  expect(before.batch).not.toBeNull();
  expect((await send().expect(status)).body.code).toBe(code);
  expect(await snapshot(id)).toEqual(before);
}

describe('L1 create batch', () => {
  it.each(['PUBLIC', 'HIDDEN'] as const)('creates a batch for a %s product', async (status) => {
    const product =
      status === 'PUBLIC' ? publicProduct : await createProduct(artisan.showroomId, status);
    const batch = await createBatch({ productId: product.id });
    expect(batch.code).toMatch(/^CS-[2-9A-HJKMNP-Z]{5}-[2-9A-HJKMNP-Z]{5}$/);
    expect(batch).toMatchObject({
      publicUrl: `${env.PUBLIC_BASE_URL.replace(/\/+$/, '')}/lo/${batch.code}`,
      status: 'IN_PRODUCTION',
      product: { id: product.id },
    });
    expect(await batchRow(batch.id)).toMatchObject({
      code: batch.code,
      productId: product.id,
      status: 'IN_PRODUCTION',
    });
  });

  it.each([
    {
      scenario: 'foreign product',
      code: 'ERR-BATCH-11',
      input: async () => ({ productId: (await createProduct(other.showroomId, 'PUBLIC')).id }),
    },
    {
      scenario: 'draft product',
      code: 'ERR-BATCH-11',
      input: async () => ({ productId: (await createProduct(artisan.showroomId, 'DRAFT')).id }),
    },
    {
      scenario: 'missing product',
      code: 'ERR-BATCH-11',
      input: () => ({ productId: randomUUID() }),
    },
    { scenario: 'zero quantity', code: 'ERR-BATCH-01', input: () => ({ quantity: 0 }) },
    { scenario: 'negative quantity', code: 'ERR-BATCH-01', input: () => ({ quantity: -5 }) },
    {
      scenario: 'excessive quantity',
      code: 'ERR-BATCH-01',
      input: () => ({ quantity: 1_000_001 }),
    },
    { scenario: 'fractional quantity', code: 'ERR-BATCH-01', input: () => ({ quantity: 1.5 }) },
    {
      scenario: 'future date',
      code: 'ERR-BATCH-02',
      input: () => ({ startDate: addDays(vnDate(), 2) }),
    },
    { scenario: 'invalid date', code: 'ERR-BATCH-02', input: () => ({ startDate: '2026-02-30' }) },
  ])('rejects $scenario without creating or changing a batch', async ({ code, input }) => {
    const overrides = await input();
    const existing = await createBatch();
    const listRows = () =>
      prisma.batch.findMany({
        where: { showroomId: { in: [artisan.showroomId, other.showroomId] } },
        orderBy: { id: 'asc' },
      });
    const before = await listRows();
    expect(before.map(({ id }) => id)).toContain(existing.id);
    expect((await post(batchInput(overrides)).expect(400)).body.code).toBe(code);
    expect(await listRows()).toEqual(before);
  });

  it('creates twenty batches concurrently with twenty distinct persisted codes', async () => {
    const results = await Promise.allSettled(Array.from({ length: 20 }, () => createBatch()));
    const batches = results.map((result) => {
      if (result.status === 'rejected') throw result.reason;
      return result.value;
    });
    expect(new Set(batches.map(({ code }) => code)).size).toBe(20);
    const rows = await prisma.batch.findMany({
      where: { id: { in: batches.map(({ id }) => id) } },
      select: { code: true, status: true },
    });
    expect(rows).toHaveLength(20);
    expect(new Set(rows.map(({ code }) => code))).toEqual(new Set(batches.map(({ code }) => code)));
    expect(rows.every(({ status }) => status === 'IN_PRODUCTION')).toBe(true);
  });
});

describe('L2 update batch and milestones', () => {
  it('adds, edits and deletes a milestone and persists its evidence', async () => {
    const { id } = await createBatch();
    const first = await createImage();
    const second = await createImage();
    const original = milestoneInput([first]);
    const added = (await add(id, original).expect(201)).body as Schema<'Milestone'>;
    expect(added).toMatchObject({ stageName: original.stageName, images: [{ id: first.mediaId }] });
    expect(await batchRow(id)).toMatchObject({
      status: 'IN_PRODUCTION',
      milestones: [{ id: added.id, stageName: original.stageName }],
    });
    const changed = {
      ...milestoneInput([second], addDays(original.performedDate, -1)),
      stageName: 'Nhuộm nan',
    };
    expect((await edit(id, added.id, changed).expect(200)).body).toMatchObject({
      id: added.id,
      stageName: changed.stageName,
      performedDate: changed.performedDate,
      images: [{ id: second.mediaId }],
    });
    expect(await batchRow(id)).toMatchObject({
      status: 'IN_PRODUCTION',
      milestones: [{ id: added.id, stageName: changed.stageName }],
    });
    const attachments = () =>
      prisma.mediaAttachment.findMany({
        where: { ownerType: 'MILESTONE', ownerId: added.id },
        select: { mediaId: true },
      });
    expect(await attachments()).toEqual([second]);
    await removeMilestone(id, added.id).expect(204);
    expect(await batchRow(id)).toMatchObject({ status: 'IN_PRODUCTION', milestones: [] });
    expect(await attachments()).toEqual([]);
  });

  it.each([
    { scenario: 'no evidence', code: 'ERR-BATCH-03', input: () => ({ images: [] }) },
    {
      scenario: 'future date',
      code: 'ERR-BATCH-04',
      input: () => ({ performedDate: addDays(vnDate(), 2) }),
    },
    {
      scenario: 'invalid date',
      code: 'ERR-BATCH-04',
      input: () => ({ performedDate: '2026-02-30' }),
    },
    { scenario: 'short stage name', code: 'ERR-BATCH-05', input: () => ({ stageName: 'a' }) },
    {
      scenario: 'long stage name',
      code: 'ERR-BATCH-05',
      input: () => ({ stageName: 'a'.repeat(61) }),
    },
    { scenario: 'missing stage', code: 'ERR-BATCH-05', input: () => ({ stageName: undefined }) },
    {
      scenario: 'unknown template stage',
      code: 'ERR-BATCH-05',
      input: () => ({ stageName: undefined, stageId: randomUUID() }),
    },
    {
      scenario: 'short description',
      code: 'ERR-BATCH-05',
      input: () => ({ description: 'short' }),
    },
    {
      scenario: 'long description',
      code: 'ERR-BATCH-05',
      input: () => ({ description: 'a'.repeat(1001) }),
    },
    {
      scenario: 'too many images',
      code: 'ERR-BATCH-05',
      input: async () => ({
        images: await Promise.all(Array.from({ length: 11 }, () => createImage())),
      }),
    },
    {
      scenario: 'foreign evidence',
      code: 'ERR-MEDIA-10',
      input: async () => ({ images: [await createImage(other.id)] }),
    },
    {
      scenario: 'wrong evidence context',
      code: 'ERR-MEDIA-10',
      input: async () => ({ images: [await createImage(artisan.id, 'PRODUCT')] }),
    },
  ])('rejects adding and editing with $scenario', async ({ code, input }) => {
    const { id } = await createBatch();
    const valid = milestoneInput([await createImage()]);
    const invalid = {
      ...valid,
      description: 'Updated milestone description',
      ...(await input()),
    };
    await rejectsWithoutChanges(id, () => add(id, invalid), 400, code);
    const saved = (await add(id, valid).expect(201)).body as Schema<'Milestone'>;
    await rejectsWithoutChanges(id, () => edit(id, saved.id, invalid), 400, code);
  });

  it('changes mutable batch fields while preserving its code, product and URL', async () => {
    const batch = await createBatch();
    const alternative = await createProduct(artisan.showroomId, 'PUBLIC');
    const updated = await patch(batch.id, {
      version: batch.version,
      quantity: 250,
      code: 'CS-AAAAA-BBBBB',
      productId: alternative.id,
      publicUrl: 'https://example.test/other',
    }).expect(200);
    expect(updated.body).toMatchObject({
      code: batch.code,
      product: batch.product,
      publicUrl: batch.publicUrl,
      quantity: 250,
      version: batch.version + 1,
    });
    expect(await batchRow(batch.id)).toMatchObject({
      code: batch.code,
      productId: batch.product.id,
      quantity: 250,
      version: batch.version + 1,
    });
    await rejectsWithoutChanges(
      batch.id,
      () => patch(batch.id, { version: batch.version, quantity: 300 }),
      409,
      'ERR-SYS-04',
    );
  });

  it('rejects invalid quantity and start dates on batch edits', async () => {
    const { id, version } = await createBatch();
    await rejectsWithoutChanges(id, () => patch(id, { version, quantity: 0 }), 400, 'ERR-BATCH-01');
    for (const startDate of ['2026-02-30', addDays(vnDate(), 2)]) {
      await rejectsWithoutChanges(id, () => patch(id, { version, startDate }), 400, 'ERR-BATCH-02');
    }
  });

  it('returns not found for foreign, missing or malformed batch IDs', async () => {
    const { id, version } = await createBatch();
    const body = milestoneInput([await createImage()]);
    const milestone = (await add(id, body).expect(201)).body as Schema<'Milestone'>;
    for (const [batchId, token] of [
      [id, other.token],
      [randomUUID(), artisan.token],
      ['malformed', artisan.token],
    ] as const) {
      for (const send of [
        () => request(app).get(`${path}/${batchId}`).auth(token, { type: 'bearer' }),
        () => patch(batchId, { version }, token),
        () => add(batchId, body, token),
        () => edit(batchId, milestone.id, body, token),
        () => removeMilestone(batchId, milestone.id, token),
      ]) {
        await rejectsWithoutChanges(id, send, 404, 'ERR-BATCH-09');
      }
    }
  });

  it('requires authentication for batch and milestone edits', async () => {
    const { id, version } = await createBatch();
    const body = milestoneInput([await createImage()]);
    const milestone = (await add(id, body).expect(201)).body as Schema<'Milestone'>;
    const batchPath = `${path}/${id}`;
    const milestonesPath = `${batchPath}/milestones`;
    for (const send of [
      () => request(app).patch(batchPath).send({ version }),
      () => request(app).post(milestonesPath).send(body),
      () => request(app).patch(`${milestonesPath}/${milestone.id}`).send(body),
      () => request(app).delete(`${milestonesPath}/${milestone.id}`),
    ]) {
      await rejectsWithoutChanges(id, send, 401, 'ERR-AUTH-01');
    }
  });

  it('rejects missing or malformed milestone IDs and a milestone from another batch', async () => {
    const { id } = await createBatch();
    const another = await createBatch();
    const body = milestoneInput([await createImage()]);
    const saved = (await add(another.id, body).expect(201)).body as Schema<'Milestone'>;
    const otherBefore = await batchRow(another.id);
    for (const milestoneId of [randomUUID(), 'malformed', saved.id]) {
      await rejectsWithoutChanges(id, () => edit(id, milestoneId, body), 404, 'ERR-BATCH-09');
      expect(await batchRow(another.id)).toEqual(otherBefore);
      await rejectsWithoutChanges(id, () => removeMilestone(id, milestoneId), 404, 'ERR-BATCH-09');
      expect(await batchRow(another.id)).toEqual(otherBefore);
    }
  });
});

describe('L3 complete batch', () => {
  it('sets the completion date and status, then locks the batch and every milestone write', async () => {
    const { id } = await createBatch();
    const body = milestoneInput([await createImage()]);
    const saved = (await add(id, body).expect(201)).body as Schema<'Milestone'>;
    const start = vnDate();
    const completed = (await complete(id).expect(200)).body as Schema<'MyBatchDetail'>;
    expect(completed).toMatchObject({ status: 'COMPLETED', milestones: [saved] });
    expect([start, vnDate()]).toContain(completed.completedDate);
    expect(await batchRow(id)).toMatchObject({
      status: 'COMPLETED',
      completedDate: new Date(`${completed.completedDate}T00:00:00Z`),
    });
    const newEvidence = await createImage();
    for (const send of [
      () => add(id, milestoneInput([newEvidence])),
      () => edit(id, saved.id, { ...body, stageName: 'Nhuộm nan' }),
      () => removeMilestone(id, saved.id),
      () => patch(id, { version: completed.version, quantity: 250 }),
      () => complete(id),
    ]) {
      await rejectsWithoutChanges(id, send, 409, 'ERR-BATCH-06');
    }
  });

  it('rejects completion without a milestone', async () => {
    const { id } = await createBatch();
    await rejectsWithoutChanges(id, () => complete(id), 409, 'ERR-BATCH-07');
  });

  it('hides the batch from another Artisan and rejects a Guest', async () => {
    const { id } = await createBatch();
    await add(id, milestoneInput([await createImage()])).expect(201);
    await rejectsWithoutChanges(id, () => complete(id, other.token), 404, 'ERR-BATCH-09');
    for (const missingId of [randomUUID(), 'malformed']) {
      await rejectsWithoutChanges(id, () => complete(missingId), 404, 'ERR-BATCH-09');
    }
    await rejectsWithoutChanges(
      id,
      () => request(app).post(`${path}/${id}/complete`),
      401,
      'ERR-AUTH-01',
    );
  });
});

describe('L5 delete batch', () => {
  it('makes the batch QR page return ERR-QR-01 once deleted, even after it was cached', async () => {
    const { id, code } = await createBatch();
    const trace = () => request(app).get(`/api/v1/trace/${code}`);
    expect((await trace().expect(200)).body.batch.code).toBe(code);
    await remove(id).expect(204);
    expect((await trace().expect(404)).body.code).toBe('ERR-QR-01');
  });

  it('deletes a batch with neither milestones nor an allotment', async () => {
    const { id } = await createBatch();
    await remove(id).expect(204);
    expect(await batchRow(id)).toBeNull();
  });

  it.each(['milestone', 'completed status', 'allotment'] as const)(
    'refuses deletion when blocked by %s',
    async (guard) => {
      const { id } = await createBatch();
      if (guard === 'milestone') await add(id, milestoneInput([await createImage()])).expect(201);
      if (guard === 'completed status') {
        // Tách riêng điều kiện trạng thái bằng một lô hoàn thành không có mốc.
        await prisma.batch.update({
          where: { id },
          data: { status: 'COMPLETED', completedDate: new Date(`${vnDate()}T00:00:00Z`) },
        });
      }
      if (guard === 'allotment') await linkAllotment(id, artisan.id, 'Linked allotment');
      await rejectsWithoutChanges(id, () => remove(id), 409, 'ERR-BATCH-08');
    },
  );

  it('hides the batch from another Artisan and rejects a Guest', async () => {
    const { id } = await createBatch();
    await rejectsWithoutChanges(id, () => remove(id, other.token), 404, 'ERR-BATCH-09');
    for (const missingId of [randomUUID(), 'malformed']) {
      await rejectsWithoutChanges(id, () => remove(missingId), 404, 'ERR-BATCH-09');
    }
    await rejectsWithoutChanges(id, () => request(app).delete(`${path}/${id}`), 401, 'ERR-AUTH-01');
  });
});
