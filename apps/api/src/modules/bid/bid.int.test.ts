import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { QuoteRequestStatus, Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import sharp from 'sharp';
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
let otherBuyerId: string;
let artisanAId: string;
let buyerToken: string;
let otherBuyerToken: string;
let artisanAToken: string;
let artisanBToken: string;
let pendingToken: string;
let adminToken: string;
let adminId: string;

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
  otherBuyerId = otherBuyer.id;
  artisanAId = artisanA.id;
  buyerToken = buyer.token;
  otherBuyerToken = otherBuyer.token;
  artisanAToken = artisanA.token;
  artisanBToken = artisanB.token;
  pendingToken = pending.token;
  adminToken = admin.token;
  adminId = admin.id;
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
      const messages = await prisma.message.findMany({
        where: { bid: { quoteRequestId: { in: requestIds } } },
        select: { id: true },
      });
      const messageIds = messages.map(({ id }) => id);
      await prisma.mediaAttachment.deleteMany({
        where: { ownerType: 'MESSAGE', ownerId: { in: messageIds } },
      });
      await prisma.message.deleteMany({ where: { id: { in: messageIds } } });
      await prisma.mediaAttachment.deleteMany({ where: { ownerId: { in: versionIds } } });
      await prisma.bidVersion.deleteMany({ where: { bidId: { in: bids.map(({ id }) => id) } } });
      await prisma.allotment.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.bid.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.quoteRequest.deleteMany({ where: { id: { in: requestIds } } });
      await prisma.mediaAsset.deleteMany({ where: { id: { in: mediaIds } } });
      await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.showroom.deleteMany({ where: { ownerId: { in: userIds } } });
      await prisma.artisanProfile.deleteMany({ where: { userId: { in: userIds } } });
      // AuditLog is append-only and references its actor; retain the Admin fixture that authored lock tests.
      await prisma.user.deleteMany({
        where: { id: { in: userIds.filter((id) => id !== adminId) } },
      });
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
    expect(notification.summary).toBe(
      `BID01 artisan A showroom vừa gửi báo giá cho yêu cầu ${quote.title}`,
    );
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
    expect((await submit(pending.id, pendingToken)).body).toMatchObject({
      code: 'ERR-AUTH-03',
      message: 'Bạn không có quyền thực hiện thao tác này.',
    });
    const admin = await createQuoteRequest();
    expect((await submit(admin.id, adminToken)).body).toMatchObject({
      code: 'ERR-AUTH-03',
      message: 'Bạn không có quyền thực hiện thao tác này.',
    });
  });

  it('normalizes notes and treats whitespace-only changes as no change', async () => {
    const quote = await createQuoteRequest();
    const created = await submit(
      quote.id,
      artisanAToken,
      validBid({ note: '  Ghi chú đã chuẩn hóa  ' }),
    );
    expect(created.status).toBe(201);
    expect(created.body.versions[0].note).toBe('Ghi chú đã chuẩn hóa');

    const noChange = await request(app)
      .post(`/api/v1/bids/${created.body.id}/versions`)
      .set('Authorization', `Bearer ${artisanAToken}`)
      .send({ ...validBid({ note: 'Ghi chú đã chuẩn hóa   ' }), baseVersion: 1 });
    expect(noChange.body.code).toBe('ERR-BID-14');
    expect(await prisma.bidVersion.count({ where: { bidId: created.body.id } })).toBe(1);

    const blankQuote = await createQuoteRequest();
    const blank = await submit(blankQuote.id, artisanAToken, validBid({ note: '   ' }));
    expect(blank.status).toBe(201);
    expect(blank.body.versions[0]).not.toHaveProperty('note');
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
    expect(
      await prisma.notification.findFirstOrThrow({
        where: { quoteRequestId: quote.id, type: 'NTF_03' },
      }),
    ).toMatchObject({
      summary: `BID01 artisan A showroom đã cập nhật báo giá (phiên bản 2) cho ${quote.title}`,
    });
  });

  it.each(['revision', 'withdrawal'] as const)(
    'rejects a %s when the artisan is locked after authentication but before the write transaction',
    async (operation) => {
      const quote = await createQuoteRequest();
      const created = await submit(quote.id);
      let releaseUserLock!: () => void;
      let signalUserLockAcquired!: () => void;
      const userLockAcquired = new Promise<void>((resolve) => {
        signalUserLockAcquired = resolve;
      });
      const holdUserLock = new Promise<void>((resolve) => {
        releaseUserLock = resolve;
      });
      const lockAndDisableUser = prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${artisanAId}::uuid FOR UPDATE`;
        signalUserLockAcquired();
        await holdUserLock;
        await tx.user.update({
          where: { id: artisanAId },
          data: { status: 'LOCKED', lockReason: 'Locked during bid operation test' },
        });
      });
      await userLockAcquired;

      const responsePromise =
        operation === 'revision'
          ? request(app)
              .post(`/api/v1/bids/${created.body.id}/versions`)
              .set('Authorization', `Bearer ${artisanAToken}`)
              .send({ ...validBid({ unitPrice: 13_000 }), baseVersion: 1 })
          : request(app)
              .post(`/api/v1/bids/${created.body.id}/withdraw`)
              .set('Authorization', `Bearer ${artisanAToken}`);
      try {
        await new Promise((resolve) => setTimeout(resolve, 100));
        releaseUserLock();
        await lockAndDisableUser;
        const response = await responsePromise;
        expect(response.status).toBe(403);
        expect(response.body.code).toBe('ERR-AUTH-08');
        expect(await prisma.bidVersion.count({ where: { bidId: created.body.id } })).toBe(1);
        expect(
          await prisma.bid.findUniqueOrThrow({ where: { id: created.body.id } }),
        ).toMatchObject({
          status: 'SUBMITTED',
        });
      } finally {
        releaseUserLock();
        await lockAndDisableUser.catch(() => undefined);
        await prisma.user.update({
          where: { id: artisanAId },
          data: { status: 'ACTIVE', lockReason: null },
        });
      }
    },
  );

  it('allows revision and withdrawal after the bid deadline until the seven-day expiry', async () => {
    const quote = await createQuoteRequest();
    const created = await submit(quote.id);
    const yesterday = addDays(vnDate(), -1);
    await prisma.quoteRequest.update({
      where: { id: quote.id },
      data: {
        bidDeadline: new Date(`${yesterday}T00:00:00.000Z`),
        bidClosesAt: bidClosesAt(yesterday),
      },
    });

    const revised = await request(app)
      .post(`/api/v1/bids/${created.body.id}/versions`)
      .set('Authorization', `Bearer ${artisanAToken}`)
      .send({ ...validBid({ unitPrice: 13_000 }), baseVersion: 1 });
    expect(revised.status).toBe(201);
    const withdrawn = await request(app)
      .post(`/api/v1/bids/${created.body.id}/withdraw`)
      .set('Authorization', `Bearer ${artisanAToken}`);
    expect(withdrawn.status).toBe(200);

    const expiredQuote = await createQuoteRequest();
    const expiredBid = await submit(expiredQuote.id);
    const eightDaysAgo = addDays(vnDate(), -8);
    await prisma.quoteRequest.update({
      where: { id: expiredQuote.id },
      data: {
        bidDeadline: new Date(`${eightDaysAgo}T00:00:00.000Z`),
        bidClosesAt: bidClosesAt(eightDaysAgo),
      },
    });
    const expiredRevision = await request(app)
      .post(`/api/v1/bids/${expiredBid.body.id}/versions`)
      .set('Authorization', `Bearer ${artisanAToken}`)
      .send({ ...validBid({ unitPrice: 14_000 }), baseVersion: 1 });
    expect(expiredRevision.body.code).toBe('ERR-BID-08');
    expect(
      (await prisma.quoteRequest.findUniqueOrThrow({ where: { id: expiredQuote.id } })).status,
    ).toBe('EXPIRED');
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
    expect(repeated.body).toMatchObject({
      code: 'ERR-BID-09',
      message: 'Báo giá đang ở trạng thái Đã rút nên không thể thực hiện thao tác này.',
    });
    const notifications = await prisma.notification.findMany({
      where: { quoteRequestId: quote.id, type: 'NTF_04' },
    });
    expect(notifications).toHaveLength(1);
    expect(notifications[0]!.summary).toBe(
      `BID01 artisan A showroom đã rút báo giá cho ${quote.title}`,
    );
  });
});

describe('TASK-BID-01 sealed reads', () => {
  it('returns RFQ detail fields for V2, V3, V5 and V6 through the JSON API', async () => {
    const quote = await createQuoteRequest();
    const first = await submit(quote.id, artisanAToken, validBid({ quantity: 500 }));
    const second = await submit(
      quote.id,
      artisanBToken,
      validBid({ unitPrice: 14_000, quantity: 100 }),
    );
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    const detailPath = `/api/v1/quote-requests/${quote.id}`;

    const openAdmin = await request(app)
      .get(detailPath)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(openAdmin.body.viewerClass).toBe('V5');
    expect(openAdmin.body.attachments).toBeDefined();
    expect(openAdmin.body).not.toHaveProperty('buyerContact');
    expect(openAdmin.body).not.toHaveProperty('myBid');

    const accepted = await request(app)
      .post(`${detailPath}/accept`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ selections: [{ bidId: first.body.id, seenVersion: 1 }] })
      .expect(200);
    expect(accepted.body.request.status).toBe('ACCEPTED');

    const [winnerDetail, otherBidderDetail, closedAdmin] = await Promise.all([
      request(app).get(detailPath).set('Authorization', `Bearer ${artisanAToken}`),
      request(app).get(detailPath).set('Authorization', `Bearer ${artisanBToken}`),
      request(app).get(detailPath).set('Authorization', `Bearer ${adminToken}`),
    ]);
    expect(winnerDetail.status).toBe(200);
    expect(winnerDetail.body).toMatchObject({
      viewerClass: 'V2',
      buyerContact: { email: expect.stringContaining('@') },
      myBid: {
        id: first.body.id,
        status: 'ACCEPTED',
        currentVersion: 1,
        unitPrice: 12_000,
        quantity: 500,
        allotmentId: expect.any(String),
      },
    });
    expect(winnerDetail.body.myBid).not.toHaveProperty('versions');
    expect(otherBidderDetail.status).toBe(200);
    expect(otherBidderDetail.body).toMatchObject({
      viewerClass: 'V3',
      myBid: {
        id: second.body.id,
        status: 'REJECTED',
        currentVersion: 1,
        unitPrice: 14_000,
        quantity: 100,
      },
    });
    expect(otherBidderDetail.body).not.toHaveProperty('buyerContact');
    expect(closedAdmin.status).toBe(200);
    expect(closedAdmin.body.viewerClass).toBe('V6');
    expect(closedAdmin.body.buyerContact.email).toContain('@');
    expect(closedAdmin.body).not.toHaveProperty('myBid');
    for (const response of [
      winnerDetail.body,
      otherBidderDetail.body,
      openAdmin.body,
      closedAdmin.body,
    ]) {
      expect(response).not.toHaveProperty('bids');
      expect(response).not.toHaveProperty('messages');
      expect(response).not.toHaveProperty('bidVersions');
    }
  });

  it('lets only the owner artisan and owner buyer read bid content', async () => {
    const quote = await createQuoteRequest();
    const created = await submit(quote.id);
    const path = `/api/v1/bids/${created.body.id}`;
    expect(
      (await request(app).get(path).set('Authorization', `Bearer ${artisanAToken}`)).status,
    ).toBe(200);
    const artisanDetail = await request(app)
      .get(path)
      .set('Authorization', `Bearer ${artisanAToken}`);
    const buyerDetail = await request(app).get(path).set('Authorization', `Bearer ${buyerToken}`);
    expect(buyerDetail.status).toBe(200);
    expect(artisanDetail.body.versions[0]).toMatchObject({
      versionNo: 1,
      unitPrice: 12_000,
      quantity: 300,
      totalAmount: 3_600_000,
      note: expect.any(String),
      sampleImages: [],
      isCurrent: true,
    });
    expect(buyerDetail.body.versions).toEqual(artisanDetail.body.versions);
    expect(artisanDetail.body).not.toHaveProperty('buyerContact');
    expect(
      (await request(app).get(path).set('Authorization', `Bearer ${artisanBToken}`)).body.code,
    ).toBe('ERR-BID-10');
    expect(
      (await request(app).get(path).set('Authorization', `Bearer ${otherBuyerToken}`)).body.code,
    ).toBe('ERR-BID-10');
    expect(
      (await request(app).get(path).set('Authorization', `Bearer ${adminToken}`)).body.code,
    ).toBe('ERR-AUTH-03');
    expect((await request(app).get(path)).status).toBe(401);
  });

  it.each([
    { role: 'Guest', token: () => undefined, status: 401, code: 'ERR-AUTH-01' },
    { role: 'Buyer', token: () => buyerToken, status: 403, code: 'ERR-AUTH-03' },
    { role: 'Admin', token: () => adminToken, status: 403, code: 'ERR-AUTH-03' },
    { role: 'unapproved Artisan', token: () => pendingToken, status: 403, code: 'ERR-AUTH-03' },
  ])('denies $role access to my bids', async ({ token, status, code }) => {
    const response = request(app).get('/api/v1/me/bids');
    const bearer = token();
    if (bearer) response.set('Authorization', `Bearer ${bearer}`);
    const result = await response;
    expect(result.status).toBe(status);
    expect(result.body.code).toBe(code);
  });

  it('paginates only the signed-in Artisan bids and counts no other Artisan bids', async () => {
    const owner = await identity('ARTISAN', 'P35 owner');
    const otherOwner = await identity('ARTISAN', 'P35 other owner');
    const ownBidIds: string[] = [];
    const otherBidIds: string[] = [];
    for (let index = 0; index < 21; index += 1) {
      const quote = await createQuoteRequest();
      const own = await submit(quote.id, owner.token);
      expect(own.status).toBe(201);
      ownBidIds.push(own.body.id);
      if (index < 2) {
        const other = await submit(quote.id, otherOwner.token);
        expect(other.status).toBe(201);
        otherBidIds.push(other.body.id);
      }
    }

    const [first, second] = await Promise.all([
      request(app).get('/api/v1/me/bids?page=1').set('Authorization', `Bearer ${owner.token}`),
      request(app).get('/api/v1/me/bids?page=2').set('Authorization', `Bearer ${owner.token}`),
    ]);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(first.body.meta).toMatchObject({ page: 1, pageSize: 20, total: 21 });
    expect(second.body.meta).toMatchObject({ page: 2, pageSize: 20, total: 21 });
    expect(first.body.items).toHaveLength(20);
    expect(second.body.items).toHaveLength(1);
    const listedIds = [...first.body.items, ...second.body.items].map(
      (item: { id: string }) => item.id,
    );
    expect(new Set(listedIds)).toEqual(new Set(ownBidIds));
    expect(listedIds).not.toContain(otherBidIds[0]);
    expect(listedIds).not.toContain(otherBidIds[1]);
  });

  it('lists and sorts request bids only for the owner buyer, and lists only my bids', async () => {
    const quote = await createQuoteRequest();
    await submit(quote.id, artisanAToken, validBid({ unitPrice: 15_000, quantity: 100 }));
    await submit(quote.id, artisanBToken, validBid({ unitPrice: 10_000, quantity: 200 }));

    const comparison = await request(app)
      .get(`/api/v1/quote-requests/${quote.id}/bids?sort=unit_price`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(comparison.status).toBe(200);
    expect(comparison.body.items[0]).toMatchObject({
      artisan: { id: expect.any(String), name: expect.any(String) },
      status: 'SUBMITTED',
      currentVersion: 1,
      unitPrice: 10_000,
      quantity: 200,
      totalAmount: 2_000_000,
    });
    expect(comparison.body.items[0]).not.toHaveProperty('sampleImages');
    expect(comparison.body.items.map((item: { unitPrice: number }) => item.unitPrice)).toEqual([
      10_000, 15_000,
    ]);
    const denied = await request(app)
      .get(`/api/v1/quote-requests/${quote.id}/bids`)
      .set('Authorization', `Bearer ${otherBuyerToken}`);
    expect(denied.body.code).toBe('ERR-RFQ-15');
    expect(
      (
        await request(app)
          .get(`/api/v1/quote-requests/${quote.id}/bids`)
          .set('Authorization', `Bearer ${artisanAToken}`)
      ).body.code,
    ).toBe('ERR-AUTH-03');
    expect(
      (
        await request(app)
          .get(`/api/v1/quote-requests/${quote.id}/bids`)
          .set('Authorization', `Bearer ${adminToken}`)
      ).body.code,
    ).toBe('ERR-AUTH-03');
    expect((await request(app).get(`/api/v1/quote-requests/${quote.id}/bids`)).status).toBe(401);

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

  it('skips corrupt comparison rows instead of failing the entire bid list', async () => {
    const quote = await createQuoteRequest();
    const valid = await submit(quote.id, artisanAToken);
    const missingShowroom = await identity('ARTISAN', 'BID01 missing showroom');
    const hidden = await submit(quote.id, missingShowroom.token, validBid({ unitPrice: 13_000 }));
    expect(hidden.status).toBe(201);
    await prisma.showroom.delete({ where: { ownerId: missingShowroom.id } });
    const missingVersionOwner = await identity('ARTISAN', 'BID01 missing version');
    const missingVersion = await prisma.bid.create({
      data: { quoteRequestId: quote.id, artisanId: missingVersionOwner.id },
    });

    const comparison = await request(app)
      .get(`/api/v1/quote-requests/${quote.id}/bids`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(comparison.status).toBe(200);
    expect(comparison.body.items.map((item: { id: string }) => item.id)).toEqual([valid.body.id]);

    const mine = await request(app)
      .get('/api/v1/me/bids')
      .set('Authorization', `Bearer ${missingVersionOwner.token}`);
    expect(mine.status).toBe(200);
    expect(mine.body.items).not.toContainEqual(expect.objectContaining({ id: missingVersion.id }));
  });
});

describe('TASK-BID-04 withdrawals on account lock', () => {
  it('withdraws all Submitted bids, updates counts and notifies Buyers while preserving an Accepted allotment', async () => {
    const lockTargetArtisan = await identity('ARTISAN', 'BID04 lock target');
    const firstRequest = await createQuoteRequest();
    const secondRequest = await createQuoteRequest('SENT', { buyerId: otherBuyerId });
    const acceptedRequest = await createQuoteRequest();
    expect(firstRequest.buyerId).toBe(buyerId);
    expect(secondRequest.buyerId).toBe(otherBuyerId);
    expect(secondRequest.buyerId).not.toBe(firstRequest.buyerId);
    const firstBid = await submit(firstRequest.id, lockTargetArtisan.token);
    const secondBid = await submit(secondRequest.id, lockTargetArtisan.token);
    const acceptedBid = await submit(
      acceptedRequest.id,
      lockTargetArtisan.token,
      validBid({ quantity: 500 }),
    );
    expect(firstBid.status).toBe(201);
    expect(secondBid.status).toBe(201);
    expect(acceptedBid.status).toBe(201);
    const submittedOwners = await prisma.bid.findMany({
      where: { id: { in: [firstBid.body.id, secondBid.body.id] } },
      select: { quoteRequestId: true, quoteRequest: { select: { buyerId: true } } },
    });
    expect(submittedOwners).toEqual(
      expect.arrayContaining([
        { quoteRequestId: firstRequest.id, quoteRequest: { buyerId } },
        { quoteRequestId: secondRequest.id, quoteRequest: { buyerId: otherBuyerId } },
      ]),
    );
    await request(app)
      .post(`/api/v1/quote-requests/${acceptedRequest.id}/accept`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ selections: [{ bidId: acceptedBid.body.id, seenVersion: 1 }] })
      .expect(200);
    const acceptedAllotment = await prisma.allotment.findUniqueOrThrow({
      where: { bidId: acceptedBid.body.id },
    });

    await request(app)
      .post(`/api/v1/admin/users/${lockTargetArtisan.id}/lock`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Vi phạm quy định của sàn.' })
      .expect(200);
    const losingAccept = await request(app)
      .post(`/api/v1/quote-requests/${firstRequest.id}/accept`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ selections: [{ bidId: firstBid.body.id, seenVersion: 1 }] });
    expect(losingAccept.body.code).toBe('ERR-RFQ-12');

    const [withdrawnA, withdrawnB, acceptedAfter] = await Promise.all([
      prisma.bid.findUniqueOrThrow({ where: { id: firstBid.body.id } }),
      prisma.bid.findUniqueOrThrow({ where: { id: secondBid.body.id } }),
      prisma.bid.findUniqueOrThrow({
        where: { id: acceptedBid.body.id },
        include: { allotment: true },
      }),
    ]);
    expect(withdrawnA.status).toBe('WITHDRAWN');
    expect(withdrawnB.status).toBe('WITHDRAWN');
    expect(acceptedAfter.status).toBe('ACCEPTED');
    expect(acceptedAfter.allotment).toMatchObject({ id: acceptedAllotment.id, status: 'AWARDED' });
    expect(
      (await prisma.quoteRequest.findUniqueOrThrow({ where: { id: firstRequest.id } })).bidCount,
    ).toBe(0);
    expect(
      (await prisma.quoteRequest.findUniqueOrThrow({ where: { id: secondRequest.id } })).bidCount,
    ).toBe(0);
    const history = await prisma.statusHistory.findMany({
      where: { entityId: { in: [firstBid.body.id, secondBid.body.id] }, transitionCode: 'ST-14' },
    });
    expect(history).toHaveLength(2);
    expect(
      history.every((event) => event.actorId === null && event.reason === 'Tài khoản hộ bị khóa'),
    ).toBe(true);
    const lockNotifications = await prisma.notification.findMany({
      where: { type: 'NTF_04', quoteRequestId: { in: [firstRequest.id, secondRequest.id] } },
      select: { recipientId: true, quoteRequestId: true },
    });
    expect(
      lockNotifications
        .map(({ recipientId, quoteRequestId }) => `${recipientId}:${quoteRequestId}`)
        .sort(),
    ).toEqual([`${buyerId}:${firstRequest.id}`, `${otherBuyerId}:${secondRequest.id}`].sort());
  });

  it('serializes a concurrent accept and account lock so exactly one bid transition commits', async () => {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const lockTargetArtisan = await identity('ARTISAN', 'BID04 accept race');
      const quoteRequest = await createQuoteRequest();
      const bid = await submit(
        quoteRequest.id,
        lockTargetArtisan.token,
        validBid({ quantity: 500 }),
      );
      expect(bid.status).toBe(201);

      const [acceptResponse, lockResponse] = await Promise.all([
        request(app)
          .post(`/api/v1/quote-requests/${quoteRequest.id}/accept`)
          .set('Authorization', `Bearer ${buyerToken}`)
          .send({ selections: [{ bidId: bid.body.id, seenVersion: 1 }] }),
        request(app)
          .post(`/api/v1/admin/users/${lockTargetArtisan.id}/lock`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ reason: 'Vi phạm quy định của sàn.' }),
      ]);

      expect(lockResponse.status).toBe(200);
      const storedBid = await prisma.bid.findUniqueOrThrow({
        where: { id: bid.body.id },
        include: { allotment: true },
      });
      const outcomeHistory = await prisma.statusHistory.findMany({
        where: {
          entityType: 'BID',
          entityId: bid.body.id,
          transitionCode: { in: ['ST-14', 'ST-16'] },
        },
      });
      expect(outcomeHistory).toHaveLength(1);
      if (acceptResponse.status === 200) {
        expect(storedBid.status).toBe('ACCEPTED');
        expect(storedBid.allotment).toMatchObject({ status: 'AWARDED' });
        expect(outcomeHistory[0]?.transitionCode).toBe('ST-16');
      } else {
        expect(acceptResponse.body.code).toBe('ERR-RFQ-12');
        expect(storedBid.status).toBe('WITHDRAWN');
        expect(storedBid.allotment).toBeNull();
        expect(outcomeHistory[0]?.transitionCode).toBe('ST-14');
      }
    }
  });
});

describe('TASK-BID-03 resubmit and version history', () => {
  it('resubmits a withdrawn bid as a new effective version and increments the public count', async () => {
    const quote = await createQuoteRequest();
    const initial = await submit(quote.id);
    await request(app)
      .post(`/api/v1/bids/${initial.body.id}/withdraw`)
      .set('Authorization', `Bearer ${artisanAToken}`);

    const result = await request(app)
      .post(`/api/v1/bids/${initial.body.id}/resubmit`)
      .set('Authorization', `Bearer ${artisanAToken}`)
      .send(validBid({ unitPrice: 14_500, quantity: 250 }));
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({
      status: 'SUBMITTED',
      currentVersion: 2,
      channel: { isOpen: true },
      versions: [
        { versionNo: 2, unitPrice: 14_500, quantity: 250, isCurrent: true },
        { versionNo: 1, unitPrice: 12_000, quantity: 300, isCurrent: false },
      ],
    });
    expect(
      (await prisma.quoteRequest.findUniqueOrThrow({ where: { id: quote.id } })).bidCount,
    ).toBe(1);
    const notification = await prisma.notification.findFirstOrThrow({
      where: { quoteRequestId: quote.id, type: 'NTF_03' },
    });
    expect(notification.recipientId).toBe(buyerId);
  });

  it('rejects a non-withdrawn bid, another artisan and resubmission after the deadline', async () => {
    const submittedQuote = await createQuoteRequest();
    const submittedBid = await submit(submittedQuote.id);
    const wrongState = await request(app)
      .post(`/api/v1/bids/${submittedBid.body.id}/resubmit`)
      .set('Authorization', `Bearer ${artisanAToken}`)
      .send(validBid());
    expect(wrongState.body.code).toBe('ERR-BID-09');
    const foreign = await request(app)
      .post(`/api/v1/bids/${submittedBid.body.id}/resubmit`)
      .set('Authorization', `Bearer ${artisanBToken}`)
      .send(validBid());
    expect(foreign.body.code).toBe('ERR-BID-10');

    const expiredQuote = await createQuoteRequest();
    const expiredBid = await submit(expiredQuote.id);
    await request(app)
      .post(`/api/v1/bids/${expiredBid.body.id}/withdraw`)
      .set('Authorization', `Bearer ${artisanAToken}`);
    const yesterday = addDays(vnDate(), -1);
    await prisma.quoteRequest.update({
      where: { id: expiredQuote.id },
      data: {
        bidDeadline: new Date(`${yesterday}T00:00:00.000Z`),
        bidClosesAt: bidClosesAt(yesterday),
      },
    });
    const afterDeadline = await request(app)
      .post(`/api/v1/bids/${expiredBid.body.id}/resubmit`)
      .set('Authorization', `Bearer ${artisanAToken}`)
      .send(validBid());
    expect(afterDeadline.body.code).toBe('ERR-BID-06');
  });
});

describe('TASK-BID-06 bid discussion', () => {
  it('sends and lists a private message, notifies the other party, enforces ownership and read-only state', async () => {
    const quote = await createQuoteRequest();
    const bid = await submit(quote.id);
    const path = `/api/v1/bids/${bid.body.id}/messages`;
    const sent = await request(app)
      .post(path)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ content: 'Tôi muốn xác nhận loại giấy.' });
    expect(sent.status).toBe(201);
    for (const key of ['unitPrice', 'quantity', 'versions', 'sampleImages', 'buyerContact']) {
      expect(sent.body).not.toHaveProperty(key);
    }
    expect(sent.body).toMatchObject({
      content: 'Tôi muốn xác nhận loại giấy.',
      sender: { id: buyerId, role: 'BUYER' },
      images: [],
    });
    const page = await request(app).get(path).set('Authorization', `Bearer ${artisanAToken}`);
    expect(page.status).toBe(200);
    expect(page.body.items[0]).not.toHaveProperty('unitPrice');
    expect(page.body.items[0]).not.toHaveProperty('versions');
    expect(page.body.items[0]).not.toHaveProperty('sampleImages');
    expect(page.body).toMatchObject({
      hasMore: false,
      channel: { isOpen: true },
      items: [{ id: sent.body.id, content: 'Tôi muốn xác nhận loại giấy.' }],
    });
    expect(
      await prisma.notification.findMany({ where: { quoteRequestId: quote.id, type: 'NTF_05' } }),
    ).toMatchObject([
      { recipientId: artisanAId, summary: expect.stringMatching(/ gửi tin nhắn về /) },
    ]);

    const denied = await request(app).get(path).set('Authorization', `Bearer ${artisanBToken}`);
    expect(denied.body.code).toBe('ERR-BID-10');
    expect(
      (await request(app).get(path).set('Authorization', `Bearer ${otherBuyerToken}`)).body.code,
    ).toBe('ERR-BID-10');
    expect(
      (await request(app).get(path).set('Authorization', `Bearer ${adminToken}`)).body.code,
    ).toBe('ERR-AUTH-03');
    expect((await request(app).get(path)).status).toBe(401);
    const empty = await request(app)
      .post(path)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ content: '   ' });
    expect(empty.body.code).toBe('ERR-BID-12');
    const tooLong = await request(app)
      .post(path)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ content: 'x'.repeat(2_001) });
    expect(tooLong.body.code).toBe('ERR-BID-12');
    const tooManyImages = await request(app)
      .post(path)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ images: [1, 2, 3, 4].map(() => ({ mediaId: randomUUID() })) });
    expect(tooManyImages.body.code).toBe('ERR-BID-12');

    await request(app)
      .post(`/api/v1/bids/${bid.body.id}/withdraw`)
      .set('Authorization', `Bearer ${artisanAToken}`);
    const closed = await request(app)
      .post(path)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ content: 'Tin sau khi rút.' });
    expect(closed.body.code).toBe('ERR-BID-11');
  });
});

describe('TASK-MEDIA-04 protected bid message images', () => {
  const initialUploadDir = env.UPLOAD_DIR;
  let uploadDir: string;
  let quoteId: string;
  let bidId: string;
  let imageId: string;
  let thumbUrl: string;

  const readImage = (token?: string, url = thumbUrl) => {
    const req = request(app).get(url);
    return token ? req.auth(token, { type: 'bearer' }) : req;
  };

  const reviewChannel = () =>
    request(app).get(`/api/v1/admin/bids/${bidId}/messages`).auth(adminToken, { type: 'bearer' });

  const reviewCount = () =>
    prisma.auditLog.count({
      where: { actorId: adminId, targetId: bidId, action: 'RFQ_VIEW_CONVERSATION' },
    });

  beforeAll(async () => {
    if (!dbUp) return;
    uploadDir = await mkdtemp(join(tmpdir(), 'vcraft-message-media-'));
    env.UPLOAD_DIR = uploadDir;
    const quote = await createQuoteRequest();
    quoteId = quote.id;
    const bid = await submit(quoteId);
    expect(bid.status).toBe(201);
    bidId = bid.body.id;
    const png = await sharp({
      create: { width: 320, height: 240, channels: 3, background: '#ac6339' },
    })
      .png()
      .toBuffer();
    const upload = await request(app)
      .post('/api/v1/media')
      .auth(buyerToken, { type: 'bearer' })
      .field('context', 'MESSAGE')
      .attach('files', png, 'fan.png')
      .expect(200);
    expect(upload.body.results[0]).toMatchObject({ ok: true, media: { id: expect.any(String) } });
    imageId = upload.body.results[0].media.id;
    mediaIds.push(imageId);
    thumbUrl = `/api/v1/media/${imageId}/thumb`;
    await request(app)
      .post(`/api/v1/bids/${bidId}/messages`)
      .auth(buyerToken, { type: 'bearer' })
      .send({ images: [{ mediaId: imageId }] })
      .expect(201);
  });

  afterAll(async () => {
    env.UPLOAD_DIR = initialUploadDir;
    if (uploadDir) await rm(uploadDir, { recursive: true, force: true });
  });

  it.each<QuoteRequestStatus>(['ACCEPTED', 'IN_PRODUCTION', 'DELIVERED', 'CANCELLED', 'EXPIRED'])(
    'lets Admin review and download a message image when the RFQ is %s',
    async (status) => {
      await prisma.quoteRequest.update({ where: { id: quoteId }, data: { status } });
      const previousReviews = await reviewCount();
      const channel = await reviewChannel()
        .expect(200)
        .expect('Cache-Control', 'private, no-store');
      expect(channel.body).toMatchObject({
        channel: { isOpen: false },
        items: [{ images: [{ id: imageId, isPrivate: true, urls: { thumb: thumbUrl } }] }],
      });
      expect(await reviewCount()).toBe(previousReviews + 1);

      const image = await readImage(adminToken)
        .expect(200)
        .expect('Content-Type', 'image/webp')
        .expect('Cache-Control', 'private, no-store');
      expect(await sharp(image.body).metadata()).toMatchObject({ format: 'webp', width: 300 });
    },
  );

  // An RFQ cannot normally have a bid in DRAFT or SENT. Check both states defensively.
  it.each<QuoteRequestStatus>(['DRAFT', 'SENT', 'BIDDING'])(
    'denies Admin access to the channel and image when the RFQ is %s',
    async (status) => {
      await prisma.quoteRequest.update({ where: { id: quoteId }, data: { status } });
      const previousReviews = await reviewCount();
      expect((await reviewChannel().expect(403)).body.code).toBe('ERR-RFQ-24');
      expect(await reviewCount()).toBe(previousReviews);
      expect((await readImage(adminToken).expect(403)).body.code).toBe('ERR-MEDIA-06');
    },
  );

  it.each<QuoteRequestStatus>(['BIDDING', 'ACCEPTED'])(
    'keeps the image private to the channel participants and authorized Admin in %s',
    async (status) => {
      await prisma.quoteRequest.update({ where: { id: quoteId }, data: { status } });
      const buyerImage = await readImage(buyerToken)
        .expect(200)
        .expect('Content-Type', 'image/webp')
        .expect('Cache-Control', 'private, no-store');
      const artisanImage = await readImage(artisanAToken)
        .expect(200)
        .expect('Content-Type', 'image/webp')
        .expect('Cache-Control', 'private, no-store');
      expect(artisanImage.body).toEqual(buyerImage.body);

      const etag = buyerImage.headers.etag;
      if (!etag) throw new Error('Expected an ETag for the protected image');
      for (const token of [undefined, otherBuyerToken, artisanBToken, pendingToken]) {
        const denied = await readImage(token)
          .set('If-None-Match', etag)
          .expect(403)
          .expect('Cache-Control', 'private, no-store');
        expect(denied.body.code).toBe('ERR-MEDIA-06');
      }
      const missingUrl = `/api/v1/media/${randomUUID()}/thumb`;
      expect((await readImage(adminToken, missingUrl).expect(403)).body.code).toBe('ERR-MEDIA-06');
    },
  );
});
