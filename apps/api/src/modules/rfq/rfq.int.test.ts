import { randomBytes, randomUUID } from 'node:crypto';
import type { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import { prisma } from '../../shared/db/prisma';
import { withRequestLock } from '../../shared/db/tx';
import { redis } from '../../shared/redis/client';
import { addDays, bidClosesAt, vnDate } from '../../shared/time/vn';
import * as show from '../show';
import * as rfqRepo from './rfq.repository';
import { applyExpiryIfDue } from './rfq.expiry';
import { transition } from './rfq.state';

const app = createApp();
const requestIds: string[] = [];
const mediaIds: string[] = [];
let dbUp = false;
let buyerId: string;
let otherBuyerId: string;
let artisanId: string;
let buyerToken: string;
let otherBuyerToken: string;
let artisanToken: string;
let activeCategoryId: string;
let hiddenCategoryId: string;
let hiddenProductId: string;
let showroomId: string;
const isActiveCategory = rfqRepo.isActiveCategory;
const findMatchingArtisanIds = show.findMatchingArtisanIds;

async function identity(role: Role, label: string) {
  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      passwordHash: 'unused',
      role,
      displayName: label,
    },
  });
  const session = await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash: randomBytes(32).toString('hex'),
      expiresAt: new Date(Date.now() + 3_600_000),
    },
  });
  return {
    id: user.id,
    token: jwt.sign({ sub: user.id, sid: session.id, role }, env.JWT_ACCESS_SECRET, {
      algorithm: 'HS256',
      expiresIn: '15m',
    }),
  };
}

function validDraft(overrides: Record<string, unknown> = {}) {
  const deadline = addDays(vnDate(), 5);
  return {
    title: `Đặt làm 500 chiếc quạt giấy ${randomUUID().slice(0, 8)}`,
    categoryId: activeCategoryId,
    quantity: 500,
    description: 'Yêu cầu quạt giấy in logo hai màu, đóng gói riêng cho từng đại biểu.',
    bidDeadline: deadline,
    deliveryDeadline: addDays(deadline, 5),
    ...overrides,
  };
}

async function createDraft(payload: Record<string, unknown> = validDraft(), token = buyerToken) {
  const response = await request(app)
    .post('/api/v1/quote-requests')
    .set('Authorization', `Bearer ${token}`)
    .send(payload);
  if (response.status === 201) requestIds.push(response.body.id as string);
  return response;
}

async function createMediaAsset() {
  const asset = await prisma.mediaAsset.create({
    data: {
      uploaderId: buyerId,
      context: 'RFQ_ATTACHMENT',
      kind: 'PDF',
      visibility: 'PRIVATE',
      originalName: 'mau.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 100,
      storageKey: `test/${randomUUID()}`,
    },
  });
  mediaIds.push(asset.id);
  return asset;
}

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  if (!dbUp) return;

  const buyer = await identity('BUYER', 'RFQ03 buyer');
  const otherBuyer = await identity('BUYER', 'RFQ03 other buyer');
  const artisan = await identity('ARTISAN', 'RFQ03 artisan');
  buyerId = buyer.id;
  buyerToken = buyer.token;
  otherBuyerId = otherBuyer.id;
  otherBuyerToken = otherBuyer.token;
  artisanId = artisan.id;
  artisanToken = artisan.token;

  const nationalId = randomUUID().replace(/\D/g, '').padEnd(12, '0').slice(0, 12);
  await prisma.artisanProfile.create({
    data: {
      userId: artisanId,
      status: 'APPROVED',
      ownerName: 'RFQ03 artisan owner',
      nationalId,
      activeNationalId: nationalId,
      phone: '0912345678',
      workshopAddress: 'Chàng Sơn, Thạch Thất, Hà Nội',
    },
  });

  const suffix = randomUUID().slice(0, 8);
  activeCategoryId = (
    await prisma.category.create({
      // Keep the API fixture out of the public PROD list. ACTIVE/HIDDEN repository behavior
      // is covered inside one uncommitted transaction below so test files remain isolated.
      data: { name: `RFQ03 fixture ${suffix}`, sortOrder: 9101, status: 'HIDDEN' },
    })
  ).id;
  hiddenCategoryId = (
    await prisma.category.create({
      data: { name: `RFQ03 hidden ${suffix}`, sortOrder: 9102, status: 'HIDDEN' },
    })
  ).id;
  showroomId = (
    await prisma.showroom.create({
      data: {
        ownerId: artisanId,
        status: 'PUBLISHED',
        name: `RFQ03 showroom ${suffix}`,
        contactPhone: '0912345678',
      },
    })
  ).id;
  await prisma.showroom.update({
    where: { id: showroomId },
    data: { categories: { connect: { id: activeCategoryId } } },
  });
  hiddenProductId = (
    await prisma.product.create({
      data: {
        showroomId,
        categoryId: activeCategoryId,
        name: `RFQ03 hidden product ${suffix}`,
        nameNormalized: `rfq03 hidden product ${suffix}`,
        status: 'HIDDEN',
      },
    })
  ).id;
});

afterAll(async () => {
  try {
    vi.restoreAllMocks();
    if (dbUp && buyerId) {
      await prisma.notification.deleteMany({
        where: {
          OR: [
            { recipientId: { in: [buyerId, otherBuyerId, artisanId] } },
            { quoteRequestId: { in: requestIds } },
          ],
        },
      });
      await prisma.mediaAttachment.deleteMany({ where: { ownerId: { in: requestIds } } });
      await prisma.quoteRequest.deleteMany({ where: { id: { in: requestIds } } });
      await prisma.mediaAsset.deleteMany({ where: { id: { in: mediaIds } } });
      await prisma.product.delete({ where: { id: hiddenProductId } });
      await prisma.showroom.delete({ where: { id: showroomId } });
      await prisma.category.deleteMany({
        where: { id: { in: [activeCategoryId, hiddenCategoryId] } },
      });
      await prisma.user.deleteMany({ where: { id: { in: [buyerId, otherBuyerId, artisanId] } } });
    }
  } finally {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  }
});

beforeEach(({ skip }) => {
  if (!dbUp) return skip('PostgreSQL is unavailable');
  vi.restoreAllMocks();
  vi.spyOn(rfqRepo, 'isActiveCategory').mockImplementation((tx, categoryId) =>
    categoryId === activeCategoryId ? Promise.resolve(true) : isActiveCategory(tx, categoryId),
  );
  vi.spyOn(show, 'findMatchingArtisanIds').mockResolvedValue([]);
});

describe('TASK-RFQ-03 API', () => {
  it('checks active and hidden categories through the PostgreSQL repository', async () => {
    await prisma.$transaction(async (tx) => {
      await tx.category.update({
        where: { id: activeCategoryId },
        data: { status: 'ACTIVE' },
      });
      expect(await isActiveCategory(tx, activeCategoryId)).toBe(true);
      await tx.category.update({
        where: { id: activeCategoryId },
        data: { status: 'HIDDEN' },
      });
      expect(await isActiveCategory(tx, activeCategoryId)).toBe(false);
    });
  });

  it('creates a title-only Draft with exactly one ST-01 history row', async () => {
    const response = await createDraft({ title: 'Bản nháp tối thiểu' });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      viewerClass: 'V1',
      title: 'Bản nháp tối thiểu',
      status: 'DRAFT',
      version: 1,
      allowedActions: ['EDIT', 'DELETE', 'PUBLISH'],
    });
    expect(
      await prisma.statusHistory.findMany({ where: { quoteRequestId: response.body.id } }),
    ).toMatchObject([
      {
        entityType: 'QUOTE_REQUEST',
        fromStatus: null,
        toStatus: 'DRAFT',
        transitionCode: 'ST-01',
        actorId: buyerId,
      },
    ]);

    const forbidden = await createDraft({ title: 'Không được tạo' }, artisanToken);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.code).toBe('ERR-AUTH-03');
    const invalid = await createDraft({ title: '' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.code).toBe('ERR-RFQ-01');

    const tooManyAttachments = await createDraft({
      title: 'Attachment limit',
      attachmentIds: Array.from({ length: 6 }, () => randomUUID()),
    });
    expect(tooManyAttachments.status).toBe(400);
    expect(tooManyAttachments.body.code).toBe('ERR-RFQ-04');
  });

  it('keeps the cached Guest detail public when Buyer and Artisan read the same RFQ', async () => {
    const asset = await createMediaAsset();
    const draft = await createDraft({
      ...validDraft({ title: `Cache privacy ${randomUUID()}` }),
      budget: 987654321,
      attachmentIds: [asset.id],
    });
    expect(draft.status).toBe(201);
    const id = draft.body.id as string;
    await request(app)
      .post(`/api/v1/quote-requests/${id}/publish`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(200);

    const guest = await request(app).get(`/api/v1/quote-requests/${id}`).expect(200);
    expect(guest.body.viewerClass).toBe('V8');
    for (const key of [
      'attachments',
      'budget',
      'buyerContact',
      'bids',
      'messages',
      'bidVersions',
    ]) {
      expect(guest.body).not.toHaveProperty(key);
    }
    const cachedGuest = await redis.get(`cache:rfq:guest:${id}`);
    expect(cachedGuest).not.toBeNull();
    const cachedJson = JSON.parse(cachedGuest!);
    expect(cachedJson.viewerClass).toBe('V8');
    for (const secret of [
      'attachments',
      'budget',
      'buyerContact',
      'bids',
      'messages',
      'bidVersions',
    ]) {
      expect(cachedJson).not.toHaveProperty(secret);
    }
    expect(JSON.stringify(cachedJson)).not.toContain(asset.id);

    const owner = await request(app)
      .get(`/api/v1/quote-requests/${id}`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(200);
    expect(owner.body.viewerClass).toBe('V1');
    expect(owner.body.buyerContact).toBeDefined();
    expect(owner.body.attachments).toEqual([expect.objectContaining({ id: asset.id })]);
    expect(owner.body.budget).toBe(987654321);

    const otherBuyer = await request(app)
      .get(`/api/v1/quote-requests/${id}`)
      .set('Authorization', `Bearer ${otherBuyerToken}`)
      .expect(200);
    expect(otherBuyer.body.viewerClass).toBe('V7');
    for (const key of [
      'attachments',
      'budget',
      'buyerContact',
      'myBid',
      'bids',
      'messages',
      'bidVersions',
    ]) {
      expect(otherBuyer.body).not.toHaveProperty(key);
    }

    const artisan = await request(app)
      .get(`/api/v1/quote-requests/${id}`)
      .set('Authorization', `Bearer ${artisanToken}`)
      .expect(200);
    expect(artisan.body.viewerClass).toBe('V4');
    expect(artisan.body).not.toHaveProperty('buyerContact');
    expect(artisan.body).toHaveProperty('attachments');
    expect(artisan.body).toHaveProperty('budget');
  });

  it('rolls back Draft and ST-01 when attachment linking fails', async () => {
    const title = `Rollback attachment ${randomUUID()}`;
    const before = await prisma.statusHistory.count({ where: { actorId: buyerId } });
    const response = await createDraft({ title, attachmentIds: [randomUUID()] });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('ERR-MEDIA-10');
    expect(await prisma.quoteRequest.count({ where: { title } })).toBe(0);
    expect(await prisma.statusHistory.count({ where: { actorId: buyerId } })).toBe(before);
  });

  it('conceals another Buyer’s Draft from every owner-only mutation and direct reads', async () => {
    const draft = await createDraft();
    expect(draft.status).toBe(201);
    const path = `/api/v1/quote-requests/${draft.body.id}`;

    for (const response of [
      await request(app)
        .patch(path)
        .set('Authorization', `Bearer ${otherBuyerToken}`)
        .send({ version: 1, title: 'Buyer khác sửa' }),
      await request(app).delete(path).set('Authorization', `Bearer ${otherBuyerToken}`),
      await request(app).post(`${path}/publish`).set('Authorization', `Bearer ${otherBuyerToken}`),
    ]) {
      expect(response.status).toBe(404);
      expect(response.body.code).toBe('ERR-RFQ-15');
    }

    const direct = await request(app).get(path).set('Authorization', `Bearer ${otherBuyerToken}`);
    expect(direct.status).toBe(404);
    expect(JSON.stringify(direct.body)).not.toContain(draft.body.title);
  });

  it('patches only supplied Draft fields, preserves null, and rejects stale versions', async () => {
    const draft = await createDraft({
      title: 'Nháp cần sửa',
      description: 'Nội dung sẽ được xóa',
      quantity: 10,
    });
    const path = `/api/v1/quote-requests/${draft.body.id}`;
    const updated = await request(app)
      .patch(path)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ version: 1, title: 'Nháp đã sửa', description: null });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({ title: 'Nháp đã sửa', quantity: 10, version: 2 });
    expect(updated.body).not.toHaveProperty('description');

    const conflict = await request(app)
      .patch(path)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ version: 1, title: 'Phiên bản cũ' });
    expect(conflict.status).toBe(409);
    expect(conflict.body).toMatchObject({
      code: 'ERR-RFQ-13',
      details: { currentStatus: 'DRAFT', currentVersion: 2 },
    });
    expect(conflict.body.message).toContain('Nháp');

    const tooManyAttachments = await request(app)
      .patch(path)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({
        version: 2,
        attachmentIds: Array.from({ length: 6 }, () => randomUUID()),
      });
    expect(tooManyAttachments.status).toBe(400);
    expect(tooManyAttachments.body.code).toBe('ERR-RFQ-04');
  });

  it('uses Vietnamese request status labels in update errors', async () => {
    const draft = await createDraft();
    await prisma.quoteRequest.update({
      where: { id: draft.body.id },
      data: { status: 'ACCEPTED' },
    });

    const rejected = await request(app)
      .patch(`/api/v1/quote-requests/${draft.body.id}`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ version: 1, title: 'Không thể sửa' });

    expect(rejected.status).toBe(409);
    expect(rejected.body.code).toBe('ERR-RFQ-06');
    expect(rejected.body.message).toContain('Đã chốt');
  });

  it('updates Sent before the first Bid, sends no second NTF-01, and rejects Bidding', async () => {
    vi.mocked(show.findMatchingArtisanIds).mockResolvedValue([artisanId]);
    const draft = await createDraft();
    const path = `/api/v1/quote-requests/${draft.body.id}`;
    const published = await request(app)
      .post(`${path}/publish`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(published.status).toBe(200);
    expect(published.body.version).toBe(2);
    expect(await prisma.notification.count({ where: { quoteRequestId: draft.body.id } })).toBe(1);

    const originalBidClosesAt = bidClosesAt(draft.body.bidDeadline);
    const revisedBidDeadline = addDays(vnDate(), 7);
    const updated = await request(app)
      .patch(path)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ version: published.body.version, quantity: 600, bidDeadline: revisedBidDeadline });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      status: 'SENT',
      quantity: 600,
      version: 3,
      bidDeadline: revisedBidDeadline,
    });
    const stored = await prisma.quoteRequest.findUniqueOrThrow({ where: { id: draft.body.id } });
    expect(stored.bidClosesAt).toEqual(bidClosesAt(revisedBidDeadline));
    expect(await prisma.notification.count({ where: { quoteRequestId: draft.body.id } })).toBe(1);

    const expiryCheck = await withRequestLock(draft.body.id, async (tx) => {
      const requestRow = await tx.quoteRequest.findUniqueOrThrow({ where: { id: draft.body.id } });
      return applyExpiryIfDue(tx, requestRow, originalBidClosesAt);
    });
    expect(expiryCheck).toMatchObject({ found: true, value: false });
    expect(
      await prisma.quoteRequest.findUniqueOrThrow({ where: { id: draft.body.id } }),
    ).toMatchObject({ status: 'SENT' });

    await prisma.quoteRequest.update({
      where: { id: draft.body.id },
      data: { status: 'BIDDING' },
    });
    const locked = await request(app)
      .patch(path)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ version: 3, quantity: 700 });
    expect(locked.status).toBe(409);
    expect(locked.body.code).toBe('ERR-RFQ-05');
  });

  it('serializes a Sent edit against the first-bid ST-03 lock so only one wins', async () => {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const draft = await createDraft();
      const path = `/api/v1/quote-requests/${draft.body.id}`;
      const published = await request(app)
        .post(`${path}/publish`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .expect(200);

      let signalLocked!: () => void;
      let releaseLock!: () => void;
      const locked = new Promise<void>((resolve) => {
        signalLocked = resolve;
      });
      const gate = new Promise<void>((resolve) => {
        releaseLock = resolve;
      });
      const firstBidTransition = withRequestLock(draft.body.id, async (tx) => {
        signalLocked();
        await gate;
        await transition(tx, {
          code: 'ST-03',
          entityType: 'QUOTE_REQUEST',
          entityId: draft.body.id,
          quoteRequestId: draft.body.id,
          actorId: artisanId,
        });
      });

      await locked;
      const edit = request(app)
        .patch(path)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ version: published.body.version, quantity: 600 })
        .then((response) => response);
      await new Promise((resolve) => setTimeout(resolve, 50));
      releaseLock();

      const [bidResult, editResult] = await Promise.all([firstBidTransition, edit]);
      expect(bidResult.found).toBe(true);
      expect(editResult.status).toBe(409);
      expect(editResult.body.code).toBe('ERR-RFQ-05');
      expect(
        await prisma.quoteRequest.findUniqueOrThrow({ where: { id: draft.body.id } }),
      ).toMatchObject({ status: 'BIDDING', quantity: 500, version: 3 });
      expect(
        await prisma.statusHistory.count({
          where: { quoteRequestId: draft.body.id, transitionCode: 'ST-03' },
        }),
      ).toBe(1);
    }
  });

  it('deletes only Draft, its ST-01 history and attachment without touching another request', async () => {
    const asset = await createMediaAsset();
    const draft = await createDraft({ title: 'Nháp có tệp', attachmentIds: [asset.id] });
    const other = await createDraft({ title: 'Nháp cần giữ lại' });
    expect(draft.status).toBe(201);
    expect(draft.body.attachments).toEqual([
      expect.objectContaining({ id: asset.id, kind: 'PDF', url: `/api/v1/media/${asset.id}/file` }),
    ]);
    expect(draft.body.buyerContact).toEqual({ email: expect.stringMatching(/@example\.test$/) });
    expect(
      (await prisma.mediaAsset.findUniqueOrThrow({ where: { id: asset.id } })).attachedAt,
    ).not.toBeNull();

    await request(app)
      .delete(`/api/v1/quote-requests/${draft.body.id}`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(204);
    expect(await prisma.quoteRequest.count({ where: { id: draft.body.id } })).toBe(0);
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: draft.body.id } })).toBe(0);
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: other.body.id } })).toBe(1);
    expect(
      (await prisma.mediaAsset.findUniqueOrThrow({ where: { id: asset.id } })).attachedAt,
    ).toBeNull();

    const sent = await createDraft();
    await request(app)
      .post(`/api/v1/quote-requests/${sent.body.id}/publish`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(200);
    const rejected = await request(app)
      .delete(`/api/v1/quote-requests/${sent.body.id}`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(rejected.status).toBe(409);
    expect(rejected.body.code).toBe('ERR-RFQ-25');
  });

  it('publishes with ST-02, Vietnam close instant and one NTF-01 per matched Artisan', async () => {
    vi.mocked(show.findMatchingArtisanIds).mockResolvedValue([artisanId, artisanId]);
    const draft = await createDraft();
    const published = await request(app)
      .post(`/api/v1/quote-requests/${draft.body.id}/publish`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(published.status).toBe(200);
    expect(published.body).toMatchObject({ status: 'SENT', allowedActions: ['EDIT', 'CANCEL'] });

    const stored = await prisma.quoteRequest.findUniqueOrThrow({ where: { id: draft.body.id } });
    expect(stored.postedAt).not.toBeNull();
    expect(stored.bidClosesAt).toEqual(bidClosesAt(published.body.bidDeadline));
    expect(
      await prisma.statusHistory.findMany({
        where: { quoteRequestId: draft.body.id },
        orderBy: { createdAt: 'asc' },
      }),
    ).toMatchObject([
      { transitionCode: 'ST-01', fromStatus: null, toStatus: 'DRAFT' },
      { transitionCode: 'ST-02', fromStatus: 'DRAFT', toStatus: 'SENT' },
    ]);
    expect(await prisma.notification.count({ where: { quoteRequestId: draft.body.id } })).toBe(1);

    const repeated = await request(app)
      .post(`/api/v1/quote-requests/${draft.body.id}/publish`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(repeated.status).toBe(409);
    expect(repeated.body.code).toBe('ERR-RFQ-06');
    expect(
      await prisma.statusHistory.count({
        where: { quoteRequestId: draft.body.id, transitionCode: 'ST-02' },
      }),
    ).toBe(1);
    expect(await prisma.notification.count({ where: { quoteRequestId: draft.body.id } })).toBe(1);
    await expect(
      prisma.notification.findFirstOrThrow({ where: { quoteRequestId: draft.body.id } }),
    ).resolves.toMatchObject({
      type: 'NTF_01',
      summary: `Có yêu cầu mới phù hợp với xưởng của bạn: ${draft.body.title}, ${draft.body.quantity} chiếc`,
    });
  });

  it('publishes NTF-01 through the real show.findMatchingArtisanIds dependency', async () => {
    vi.mocked(show.findMatchingArtisanIds).mockImplementation(findMatchingArtisanIds);
    const draft = await createDraft();
    const published = await request(app)
      .post(`/api/v1/quote-requests/${draft.body.id}/publish`)
      .set('Authorization', `Bearer ${buyerToken}`);

    expect(published.status).toBe(200);
    expect(
      await prisma.notification.count({
        where: { quoteRequestId: draft.body.id, recipientId: artisanId, type: 'NTF_01' },
      }),
    ).toBe(1);
  });

  it.each([
    ['short title', { title: 'Quá ngắn' }, 'ERR-RFQ-01'],
    ['missing category', { categoryId: null }, 'ERR-RFQ-01'],
    ['missing quantity', { quantity: null }, 'ERR-RFQ-01'],
    ['short description', { description: 'Mô tả ngắn' }, 'ERR-RFQ-01'],
    ['deadline today', { bidDeadline: vnDate() }, 'ERR-RFQ-02'],
    ['deadline over 30 days', { bidDeadline: addDays(vnDate(), 31) }, 'ERR-RFQ-02'],
    [
      'delivery not after deadline',
      { bidDeadline: addDays(vnDate(), 5), deliveryDeadline: addDays(vnDate(), 5) },
      'ERR-RFQ-03',
    ],
  ])('rejects BRULE-19: %s and keeps the request Draft', async (_name, patch, code) => {
    const draft = await createDraft(validDraft(patch));
    const response = await request(app)
      .post(`/api/v1/quote-requests/${draft.body.id}/publish`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(response.status).toBe(
      code === 'ERR-RFQ-01' || code === 'ERR-RFQ-02' || code === 'ERR-RFQ-03' ? 400 : 409,
    );
    expect(response.body.code).toBe(code);
    expect(
      await prisma.quoteRequest.findUniqueOrThrow({ where: { id: draft.body.id } }),
    ).toMatchObject({
      status: 'DRAFT',
      postedAt: null,
    });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: draft.body.id } })).toBe(1);
  });

  it('rechecks active category and public reference product at publish time', async () => {
    const hiddenCategory = await createDraft();
    await prisma.quoteRequest.update({
      where: { id: hiddenCategory.body.id },
      data: { categoryId: hiddenCategoryId },
    });
    const categoryResponse = await request(app)
      .post(`/api/v1/quote-requests/${hiddenCategory.body.id}/publish`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(categoryResponse.status).toBe(400);
    expect(categoryResponse.body.code).toBe('ERR-RFQ-01');

    const hiddenProduct = await createDraft();
    await prisma.quoteRequest.update({
      where: { id: hiddenProduct.body.id },
      data: { referenceProductId: hiddenProductId, referenceProductName: 'Mẫu đã ẩn' },
    });
    const productResponse = await request(app)
      .post(`/api/v1/quote-requests/${hiddenProduct.body.id}/publish`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(productResponse.status).toBe(400);
    expect(productResponse.body.code).toBe('ERR-RFQ-23');
  });

  it('serializes concurrent Publish calls and emits ST-02/NTF-01 only once', async () => {
    vi.mocked(show.findMatchingArtisanIds).mockResolvedValue([artisanId]);
    const draft = await createDraft();
    const publish = () =>
      request(app)
        .post(`/api/v1/quote-requests/${draft.body.id}/publish`)
        .set('Authorization', `Bearer ${buyerToken}`);
    const responses = await Promise.all([publish(), publish()]);
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(responses.find(({ status }) => status === 409)?.body.code).toBe('ERR-RFQ-06');
    expect(
      await prisma.statusHistory.count({
        where: { quoteRequestId: draft.body.id, transitionCode: 'ST-02' },
      }),
    ).toBe(1);
    expect(await prisma.notification.count({ where: { quoteRequestId: draft.body.id } })).toBe(1);
  });

  it('rolls back state, history and notifications if NTF-01 insertion fails', async () => {
    vi.mocked(show.findMatchingArtisanIds).mockResolvedValue([randomUUID()]);
    const draft = await createDraft();
    const response = await request(app)
      .post(`/api/v1/quote-requests/${draft.body.id}/publish`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(response.status).toBe(500);
    expect(response.body.code).toBe('ERR-SYS-03');
    expect(
      await prisma.quoteRequest.findUniqueOrThrow({ where: { id: draft.body.id } }),
    ).toMatchObject({
      status: 'DRAFT',
      postedAt: null,
    });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: draft.body.id } })).toBe(1);
    expect(await prisma.notification.count({ where: { quoteRequestId: draft.body.id } })).toBe(0);
  });
});
