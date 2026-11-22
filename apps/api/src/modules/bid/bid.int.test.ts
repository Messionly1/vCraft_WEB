import { randomBytes, randomUUID } from 'node:crypto';
import type { QuoteRequestStatus, Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import { prisma } from '../../shared/db/prisma';
import { redis } from '../../shared/redis/client';
import { addDays, bidClosesAt, vnDate } from '../../shared/time/vn';

const app = createApp();
const userIds: string[] = [];
const requestIds: string[] = [];
const mediaIds: string[] = [];
let dbUp = false;
let buyerId: string;
let artisanAId: string;
let buyerToken: string;
let otherBuyerToken: string;
let artisanAToken: string;
let artisanBToken: string;
let pendingToken: string;
let adminToken: string;

async function identity(role: Role, label: string, approved = true) {
  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      passwordHash: 'unused',
      role,
      displayName: label,
    },
  });
  userIds.push(user.id);
  if (role === 'ARTISAN') {
    const nationalId = randomUUID().replace(/\D/g, '').padEnd(12, '0').slice(0, 12);
    await prisma.artisanProfile.create({
      data: {
        userId: user.id,
        status: approved ? 'APPROVED' : 'PENDING',
        ownerName: `${label} owner`,
        nationalId,
        activeNationalId: nationalId,
        phone: '0912345678',
        workshopAddress: 'Chàng Sơn, Thạch Thất, Hà Nội',
      },
    });
    await prisma.showroom.create({
      data: {
        ownerId: user.id,
        status: 'PUBLISHED',
        slug: `bid-${randomUUID().slice(0, 8)}`,
        name: `${label} showroom`,
        contactPhone: '0912345678',
      },
    });
  }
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

async function createQuoteRequest(
  status: QuoteRequestStatus = 'SENT',
  overrides: Record<string, unknown> = {},
) {
  const deadline = addDays(vnDate(), 5);
  const row = await prisma.quoteRequest.create({
    data: {
      buyerId,
      title: `Đặt làm quạt ${randomUUID().slice(0, 8)}`,
      quantity: 500,
      description: 'Yêu cầu làm quạt giấy thủ công theo mẫu dành cho sự kiện.',
      bidDeadline: new Date(`${deadline}T00:00:00.000Z`),
      bidClosesAt: bidClosesAt(deadline),
      deliveryDeadline: new Date(`${addDays(deadline, 5)}T00:00:00.000Z`),
      status,
      postedAt: new Date(),
      ...overrides,
    },
  });
  requestIds.push(row.id);
  return row;
}

const validBid = (overrides: Record<string, unknown> = {}) => ({
  unitPrice: 12_000,
  quantity: 300,
  completionDate: addDays(vnDate(), 8),
  note: 'Mẫu nan tre và giấy dó.',
  ...overrides,
});

async function submit(requestId: string, token = artisanAToken, body = validBid()) {
  return request(app)
    .post(`/api/v1/quote-requests/${requestId}/bids`)
    .set('Authorization', `Bearer ${token}`)
    .send(body);
}

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  if (!dbUp) return;
  const buyer = await identity('BUYER', 'BID01 buyer');
  const otherBuyer = await identity('BUYER', 'BID01 other buyer');
  const artisanA = await identity('ARTISAN', 'BID01 artisan A');
  const artisanB = await identity('ARTISAN', 'BID01 artisan B');
  const pending = await identity('ARTISAN', 'BID01 pending', false);
  const admin = await identity('ADMIN', 'BID01 admin');
  buyerId = buyer.id;
  artisanAId = artisanA.id;
  buyerToken = buyer.token;
  otherBuyerToken = otherBuyer.token;
  artisanAToken = artisanA.token;
  artisanBToken = artisanB.token;
  pendingToken = pending.token;
  adminToken = admin.token;
});

beforeEach(({ skip }) => {
  if (!dbUp) skip();
});

afterAll(async () => {
  try {
    if (dbUp) {
      await prisma.notification.deleteMany({
        where: { OR: [{ recipientId: { in: userIds } }, { quoteRequestId: { in: requestIds } }] },
      });
      const bids = await prisma.bid.findMany({
        where: { quoteRequestId: { in: requestIds } },
        select: { id: true, versions: { select: { id: true } } },
      });
      const versionIds = bids.flatMap((bid) => bid.versions.map((version) => version.id));
      await prisma.mediaAttachment.deleteMany({ where: { ownerId: { in: versionIds } } });
      await prisma.bidVersion.deleteMany({ where: { bidId: { in: bids.map(({ id }) => id) } } });
      await prisma.bid.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.quoteRequest.deleteMany({ where: { id: { in: requestIds } } });
      await prisma.mediaAsset.deleteMany({ where: { id: { in: mediaIds } } });
      await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.showroom.deleteMany({ where: { ownerId: { in: userIds } } });
      await prisma.artisanProfile.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
  } finally {
    await redis.quit().catch(() => undefined);
    await prisma.$disconnect();
  }
});

describe('TASK-BID-01 write operations', () => {
  it('submits version 1, moves Sent to Bidding once, increments bidCount, and emits NTF-02', async () => {
    const quote = await createQuoteRequest();
    const response = await submit(quote.id);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      status: 'SUBMITTED',
      currentVersion: 1,
      versions: [{ versionNo: 1, unitPrice: 12_000, quantity: 300 }],
      channel: { isOpen: true },
    });
    const stored = await prisma.quoteRequest.findUniqueOrThrow({ where: { id: quote.id } });
    expect(stored).toMatchObject({ status: 'BIDDING', bidCount: 1 });
    expect(
      await prisma.statusHistory.count({
        where: { quoteRequestId: quote.id, transitionCode: { in: ['ST-03', 'ST-12'] } },
      }),
    ).toBe(2);
    const notification = await prisma.notification.findFirstOrThrow({
      where: { quoteRequestId: quote.id, type: 'NTF_02' },
    });
    expect(notification.recipientId).toBe(buyerId);
    expect(notification.summary).not.toContain('12000');
  });

  it('accepts two simultaneous first bids but records ST-03 exactly once', async () => {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const quote = await createQuoteRequest();
      const [a, b] = await Promise.all([
        submit(quote.id, artisanAToken),
        submit(quote.id, artisanBToken, validBid({ unitPrice: 13_000, quantity: 200 })),
      ]);
      expect([a.status, b.status]).toEqual([201, 201]);
      const stored = await prisma.quoteRequest.findUniqueOrThrow({ where: { id: quote.id } });
      expect(stored).toMatchObject({ status: 'BIDDING', bidCount: 2 });
      expect(
        await prisma.statusHistory.count({
          where: { quoteRequestId: quote.id, transitionCode: 'ST-03' },
        }),
      ).toBe(1);
    }
  });

  it('attaches private sample images to the immutable version', async () => {
    const quote = await createQuoteRequest();
    const asset = await prisma.mediaAsset.create({
      data: {
        uploaderId: artisanAId,
        context: 'BID_SAMPLE',
        visibility: 'PRIVATE',
        originalName: 'sample.webp',
        mimeType: 'image/webp',
        sizeBytes: 100,
        width: 100,
        height: 100,
        storageKey: `bid-test/${randomUUID()}`,
      },
    });
    mediaIds.push(asset.id);
    const response = await submit(
      quote.id,
      artisanAToken,
      validBid({ sampleImages: [{ mediaId: asset.id, alt: 'Mẫu quạt' }] }),
    );
    expect(response.status).toBe(201);
    expect(response.body.versions[0].sampleImages[0]).toMatchObject({
      id: asset.id,
      alt: 'Mẫu quạt',
      isPrivate: true,
    });
    const version = await prisma.bidVersion.findFirstOrThrow({
      where: { bidId: response.body.id },
    });
    expect(
      await prisma.mediaAttachment.count({
        where: { ownerType: 'BID_VERSION', ownerId: version.id, mediaId: asset.id },
      }),
    ).toBe(1);
  });

  it('rejects duplicate submission and all BID-specific input limits', async () => {
    const duplicate = await createQuoteRequest();
    expect((await submit(duplicate.id)).status).toBe(201);
    expect((await submit(duplicate.id)).body.code).toBe('ERR-BID-05');

    const price = await createQuoteRequest();
    expect((await submit(price.id, artisanAToken, validBid({ unitPrice: 0 }))).body.code).toBe(
      'ERR-BID-02',
    );
    const quantity = await createQuoteRequest();
    expect((await submit(quantity.id, artisanAToken, validBid({ quantity: 501 }))).body.code).toBe(
      'ERR-BID-03',
    );
    const completion = await createQuoteRequest();
    expect(
      (
        await submit(
          completion.id,
          artisanAToken,
          validBid({ completionDate: addDays(vnDate(), -1) }),
        )
      ).body.code,
    ).toBe('ERR-BID-04');
    const images = await createQuoteRequest();
    expect(
      (
        await submit(
          images.id,
          artisanAToken,
          validBid({ sampleImages: Array.from({ length: 6 }, () => ({ mediaId: randomUUID() })) }),
        )
      ).body.code,
    ).toBe('ERR-BID-13');

    const malformed = await createQuoteRequest();
    expect(
      (await submit(malformed.id, artisanAToken, validBid({ unitPrice: '12000' }))).body.code,
    ).toBe('ERR-BID-01');

    const missingMedia = await createQuoteRequest();
    expect(
      (
        await submit(
          missingMedia.id,
          artisanAToken,
          validBid({ sampleImages: [{ mediaId: randomUUID() }] }),
        )
      ).body.code,
    ).toBe('ERR-MEDIA-10');
    expect(await prisma.bid.count({ where: { quoteRequestId: missingMedia.id } })).toBe(0);
  });

  it('maps deadline, closed request, and role failures without creating bids', async () => {
    const past = addDays(vnDate(), -1);
    const overdue = await createQuoteRequest('SENT', {
      bidDeadline: new Date(`${past}T00:00:00.000Z`),
      bidClosesAt: bidClosesAt(past),
    });
    expect((await submit(overdue.id)).body.code).toBe('ERR-BID-06');
    expect(
      (await prisma.quoteRequest.findUniqueOrThrow({ where: { id: overdue.id } })).status,
    ).toBe('EXPIRED');

    const accepted = await createQuoteRequest('ACCEPTED');
    expect((await submit(accepted.id)).body.code).toBe('ERR-BID-07');
    const cancelled = await createQuoteRequest('CANCELLED');
    expect((await submit(cancelled.id)).body.code).toBe('ERR-BID-08');
    const pending = await createQuoteRequest();
    expect((await submit(pending.id, pendingToken)).body.code).toBe('ERR-AUTH-03');
    const admin = await createQuoteRequest();
    expect((await submit(admin.id, adminToken)).body.code).toBe('ERR-AUTH-03');
  });

  it('creates immutable revisions and rejects no-op and stale versions', async () => {
    const quote = await createQuoteRequest();
    const created = await submit(quote.id);
    const bidId = created.body.id as string;
    const revised = await request(app)
      .post(`/api/v1/bids/${bidId}/versions`)
      .set('Authorization', `Bearer ${artisanAToken}`)
      .send({ ...validBid({ unitPrice: 15_000 }), baseVersion: 1 });
    expect(revised.status).toBe(201);
    expect(
      revised.body.versions.map((version: { versionNo: number }) => version.versionNo),
    ).toEqual([2, 1]);
    expect(revised.body.versions[1].unitPrice).toBe(12_000);
    expect(
      (await prisma.quoteRequest.findUniqueOrThrow({ where: { id: quote.id } })).bidCount,
    ).toBe(1);

    const noChange = await request(app)
      .post(`/api/v1/bids/${bidId}/versions`)
      .set('Authorization', `Bearer ${artisanAToken}`)
      .send({ ...validBid({ unitPrice: 15_000 }), baseVersion: 2 });
    expect(noChange.body.code).toBe('ERR-BID-14');
    const stale = await request(app)
      .post(`/api/v1/bids/${bidId}/versions`)
      .set('Authorization', `Bearer ${artisanAToken}`)
      .send({ ...validBid({ unitPrice: 16_000 }), baseVersion: 1 });
    expect(stale.body.code).toBe('ERR-BID-15');
    expect(await prisma.bidVersion.count({ where: { bidId } })).toBe(2);
    expect(
      await prisma.notification.count({ where: { quoteRequestId: quote.id, type: 'NTF_03' } }),
    ).toBe(1);
  });

  it('withdraws atomically, decrements bidCount once, and closes the channel', async () => {
    const quote = await createQuoteRequest();
    const created = await submit(quote.id);
    const withdrawn = await request(app)
      .post(`/api/v1/bids/${created.body.id}/withdraw`)
      .set('Authorization', `Bearer ${artisanAToken}`);
    expect(withdrawn.status).toBe(200);
    expect(withdrawn.body).toMatchObject({
      status: 'WITHDRAWN',
      channel: { isOpen: false, readOnlyReason: 'BID_WITHDRAWN' },
    });
    expect(
      (await prisma.quoteRequest.findUniqueOrThrow({ where: { id: quote.id } })).bidCount,
    ).toBe(0);
    const repeated = await request(app)
      .post(`/api/v1/bids/${created.body.id}/withdraw`)
      .set('Authorization', `Bearer ${artisanAToken}`);
    expect(repeated.body.code).toBe('ERR-BID-09');
    expect(
      await prisma.notification.count({ where: { quoteRequestId: quote.id, type: 'NTF_04' } }),
    ).toBe(1);
  });
});

describe('TASK-BID-01 sealed reads', () => {
  it('lets only the owner artisan and owner buyer read bid content', async () => {
    const quote = await createQuoteRequest();
    const created = await submit(quote.id);
    const path = `/api/v1/bids/${created.body.id}`;
    expect(
      (await request(app).get(path).set('Authorization', `Bearer ${artisanAToken}`)).status,
    ).toBe(200);
    expect((await request(app).get(path).set('Authorization', `Bearer ${buyerToken}`)).status).toBe(
      200,
    );
    expect(
      (await request(app).get(path).set('Authorization', `Bearer ${artisanBToken}`)).body.code,
    ).toBe('ERR-BID-10');
    expect(
      (await request(app).get(path).set('Authorization', `Bearer ${otherBuyerToken}`)).body.code,
    ).toBe('ERR-BID-10');
    expect(
      (await request(app).get(path).set('Authorization', `Bearer ${adminToken}`)).body.code,
    ).toBe('ERR-AUTH-03');
  });

  it('lists and sorts request bids only for the owner buyer, and lists only my bids', async () => {
    const quote = await createQuoteRequest();
    await submit(quote.id, artisanAToken, validBid({ unitPrice: 15_000, quantity: 100 }));
    await submit(quote.id, artisanBToken, validBid({ unitPrice: 10_000, quantity: 200 }));

    const comparison = await request(app)
      .get(`/api/v1/quote-requests/${quote.id}/bids?sort=unit_price`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(comparison.status).toBe(200);
    expect(comparison.body.items.map((item: { unitPrice: number }) => item.unitPrice)).toEqual([
      10_000, 15_000,
    ]);
    const denied = await request(app)
      .get(`/api/v1/quote-requests/${quote.id}/bids`)
      .set('Authorization', `Bearer ${otherBuyerToken}`);
    expect(denied.body.code).toBe('ERR-RFQ-15');

    const mine = await request(app)
      .get('/api/v1/me/bids?status=SUBMITTED')
      .set('Authorization', `Bearer ${artisanAToken}`);
    expect(mine.status).toBe(200);
    const ownRow = mine.body.items.find(
      (item: { quoteRequest: { id: string } }) => item.quoteRequest.id === quote.id,
    );
    expect(ownRow).toBeDefined();
    expect(ownRow.id).not.toBe(comparison.body.items[0].id);
    expect(mine.body.meta).toMatchObject({ page: 1, pageSize: 20 });
  });
});
