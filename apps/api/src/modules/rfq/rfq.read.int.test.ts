import { randomBytes, randomUUID } from 'node:crypto';
import type { BidStatus, QuoteRequestStatus, Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import { prisma } from '../../shared/db/prisma';
import { lockRow, withTx } from '../../shared/db/tx';
import { connectRedis, redis } from '../../shared/redis/client';
import * as media from '../media';
import * as show from '../show';
import * as rfq from './index';

const app = createApp();
const findMatchingRequestIds = show.findMatchingRequestIds;
const userIds: string[] = [];
const requestIds: string[] = [];
const categoryIds: string[] = [];
let dbUp = false;
let redisUp = false;

let owner: Identity;
let otherBuyer: Identity;
let artisan: Identity;
let otherArtisan: Identity;
let admin: Identity;
let matchCategoryId: string;
let otherCategoryId: string;
let matchingOpenId: string;
let nonMatchingOpenId: string;
let overdueBiddingId: string;
let acceptedId: string;
let deliveredId: string;
let expiredId: string;
let buyerCancelledId: string;
let adminCancelledId: string;
let draftId: string;
let showroomId: string;
let attachmentId: string;

interface Identity {
  id: string;
  token: string;
}

const auth = (identity: Identity) => ({ Authorization: `Bearer ${identity.token}` });
const days = (n: number) => new Date(Date.now() + n * 86_400_000);

async function identity(role: Role, label: string, approved = false): Promise<Identity> {
  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@rfq04.test`,
      passwordHash: 'unused',
      role,
      displayName: label,
      phone: '0901234567',
      ...(role === 'ADMIN'
        ? { adminNationalId: randomUUID().replace(/\D/g, '').padEnd(12, '1').slice(0, 12) }
        : {}),
    },
  });
  userIds.push(user.id);
  if (role === 'ARTISAN') {
    const nationalId = String(800_000_000_000 + userIds.length).slice(0, 12);
    await prisma.artisanProfile.create({
      data: {
        userId: user.id,
        status: approved ? 'APPROVED' : 'PENDING',
        ownerName: label,
        nationalId,
        activeNationalId: nationalId,
        phone: '0901234567',
        workshopAddress: 'Làng nghề thử nghiệm',
      },
    });
  }
  const session = await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash: randomBytes(32).toString('hex'),
      expiresAt: days(1),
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

async function createRfq(
  status: QuoteRequestStatus,
  overrides: Record<string, unknown> = {},
): Promise<string> {
  const row = await prisma.quoteRequest.create({
    data: {
      buyerId: owner.id,
      title: `RFQ04 ${status} ${randomUUID().slice(0, 8)}`,
      categoryId: otherCategoryId,
      quantity: 100,
      description: 'Mô tả kín dùng để kiểm tra phân quyền chi tiết yêu cầu báo giá.',
      budget: 25_000_000,
      bidDeadline: days(5),
      bidClosesAt: days(6),
      deliveryDeadline: days(10),
      status,
      postedAt: status === 'DRAFT' ? null : days(-1),
      ...(status === 'ACCEPTED' || status === 'IN_PRODUCTION' || status === 'DELIVERED'
        ? { acceptedAt: days(-2) }
        : {}),
      ...(status === 'EXPIRED' ? { expiredAt: days(-1) } : {}),
      ...overrides,
    },
  });
  requestIds.push(row.id);
  return row.id;
}

async function createBid(
  quoteRequestId: string,
  artisanId: string,
  status: BidStatus,
  withAllotment = false,
) {
  const bid = await prisma.bid.create({
    data: { quoteRequestId, artisanId, status, acceptedVersion: status === 'ACCEPTED' ? 1 : null },
  });
  await prisma.bidVersion.create({
    data: {
      bidId: bid.id,
      versionNo: 1,
      unitPrice: 200_000,
      quantity: 100,
      completionDate: days(9),
    },
  });
  if (withAllotment) {
    await prisma.allotment.create({
      data: {
        quoteRequestId,
        bidId: bid.id,
        artisanId,
        bidVersionNo: 1,
        quantity: 100,
        unitPrice: 200_000,
        committedDate: days(9),
      },
    });
  }
  return bid;
}

async function clearGuestCache(): Promise<void> {
  if (!redisUp) return;
  let cursor = '0';
  do {
    const [next, keys] = await redis.scan(cursor, 'MATCH', 'cache:rfq:guest:*', 'COUNT', 100);
    cursor = next;
    if (keys.length) await redis.del(...keys);
  } while (cursor !== '0');
}

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  if (!dbUp) return;
  await connectRedis();
  redisUp = redis.status === 'ready';

  owner = await identity('BUYER', 'RFQ04 owner');
  otherBuyer = await identity('BUYER', 'RFQ04 other buyer');
  artisan = await identity('ARTISAN', 'RFQ04 approved artisan', true);
  otherArtisan = await identity('ARTISAN', 'RFQ04 other artisan', true);
  admin = await identity('ADMIN', 'RFQ04 admin');

  matchCategoryId = (
    await prisma.category.create({
      data: { name: `RFQ04 match ${randomUUID()}`, sortOrder: 9201, status: 'HIDDEN' },
    })
  ).id;
  otherCategoryId = (
    await prisma.category.create({
      data: { name: `RFQ04 other ${randomUUID()}`, sortOrder: 9202, status: 'HIDDEN' },
    })
  ).id;
  categoryIds.push(matchCategoryId, otherCategoryId);

  showroomId = (
    await prisma.showroom.create({
      data: {
        ownerId: artisan.id,
        name: 'RFQ04 matching showroom',
        contactPhone: '0901234567',
        categories: { connect: { id: matchCategoryId } },
      },
    })
  ).id;

  matchingOpenId = await createRfq('SENT', {
    categoryId: matchCategoryId,
    postedAt: days(-10),
    bidCount: 2,
  });
  nonMatchingOpenId = await createRfq('BIDDING', { postedAt: days(-1), bidCount: 7 });
  overdueBiddingId = await createRfq('BIDDING', {
    bidClosesAt: days(-1),
    postedAt: days(-2),
    bidCount: 1,
  });
  acceptedId = await createRfq('ACCEPTED', { bidCount: 1, allotmentCount: 1 });
  deliveredId = await createRfq('DELIVERED', { bidCount: 1, allotmentCount: 1 });
  expiredId = await createRfq('EXPIRED');
  buyerCancelledId = await createRfq('CANCELLED', {
    cancelledBy: 'BUYER',
    cancelReason: 'Buyer thay đổi nhu cầu',
    cancelledAt: days(-1),
  });
  adminCancelledId = await createRfq('CANCELLED', {
    cancelledBy: 'ADMIN',
    cancelReason: 'Vi phạm quy định của sàn',
    cancelledAt: days(-1),
  });
  draftId = await createRfq('DRAFT');

  attachmentId = (
    await prisma.mediaAsset.create({
      data: {
        uploaderId: owner.id,
        context: 'RFQ_ATTACHMENT',
        kind: 'PDF',
        visibility: 'PRIVATE',
        originalName: 'rfq04-specification.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 321,
        storageKey: `test/rfq04/${randomUUID()}`,
        attachedAt: new Date(),
        attachments: {
          create: { ownerType: 'QUOTE_REQUEST', ownerId: matchingOpenId, position: 0 },
        },
      },
    })
  ).id;

  await createBid(nonMatchingOpenId, artisan.id, 'SUBMITTED');
  await createBid(overdueBiddingId, otherArtisan.id, 'SUBMITTED');
  await createBid(acceptedId, artisan.id, 'ACCEPTED', true);
  await createBid(adminCancelledId, artisan.id, 'SUBMITTED');
});

beforeEach(async ({ skip }) => {
  if (!dbUp) return skip('PostgreSQL is unavailable');
  vi.restoreAllMocks();
  vi.spyOn(show, 'findMatchingRequestIds').mockImplementation(
    async (_artisanId, requests) =>
      new Set(
        requests.filter(({ categoryId }) => categoryId === matchCategoryId).map(({ id }) => id),
      ),
  );
  vi.spyOn(show, 'isMatch').mockImplementation(
    async (_artisanId, criteria) => criteria.categoryId === matchCategoryId,
  );
  await clearGuestCache();
});

afterAll(async () => {
  try {
    vi.restoreAllMocks();
    if (dbUp) {
      await clearGuestCache();
      await prisma.notification.deleteMany({
        where: { OR: [{ recipientId: { in: userIds } }, { quoteRequestId: { in: requestIds } }] },
      });
      await prisma.allotment.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      const bidIds = (
        await prisma.bid.findMany({
          where: { quoteRequestId: { in: requestIds } },
          select: { id: true },
        })
      ).map(({ id }) => id);
      await prisma.bidVersion.deleteMany({ where: { bidId: { in: bidIds } } });
      await prisma.bid.deleteMany({ where: { id: { in: bidIds } } });
      await prisma.quoteRequest.deleteMany({ where: { id: { in: requestIds } } });
      await prisma.mediaAsset.deleteMany({ where: { id: attachmentId } });
      await prisma.showroom.deleteMany({ where: { id: showroomId } });
      await prisma.category.deleteMany({ where: { id: { in: categoryIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
  } finally {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  }
});

describe('TASK-RFQ-04 listQuoteRequests', () => {
  it.each(['OPEN', 'IN_PROGRESS', 'CLOSED'] as const)(
    'filters %s and never exposes Draft/Admin-cancelled',
    async (state) => {
      const expectedIds =
        state === 'OPEN'
          ? [matchingOpenId, nonMatchingOpenId]
          : state === 'IN_PROGRESS'
            ? [acceptedId]
            : [deliveredId, expiredId, buyerCancelledId];
      const response = await request(app).get(`/api/v1/quote-requests?state=${state}`);
      expect(response.status).toBe(200);
      const ids = response.body.items.map(({ id }: { id: string }) => id);
      expect(ids).toEqual(expect.arrayContaining(expectedIds));
      expect(ids).not.toContain(draftId);
      expect(ids).not.toContain(adminCancelledId);
      expect(ids).not.toContain(overdueBiddingId);
    },
  );

  it('implements ADR-15: overdue Bidding appears only in ALL', async () => {
    const [open, all] = await Promise.all([
      request(app).get('/api/v1/quote-requests?state=OPEN'),
      request(app).get('/api/v1/quote-requests?state=ALL'),
    ]);
    expect(open.body.items.map(({ id }: { id: string }) => id)).not.toContain(overdueBiddingId);
    expect(all.body.items.map(({ id }: { id: string }) => id)).toContain(overdueBiddingId);
  });

  it('filters category, paginates by 20 and returns only summary-safe fields', async () => {
    const extraIds = await Promise.all(
      Array.from({ length: 21 }, () => createRfq('SENT', { categoryId: otherCategoryId })),
    );
    const first = await request(app).get(
      `/api/v1/quote-requests?state=OPEN&categoryId=${otherCategoryId}&page=1`,
    );
    const second = await request(app).get(
      `/api/v1/quote-requests?state=OPEN&categoryId=${otherCategoryId}&page=2`,
    );
    expect(first.status).toBe(200);
    expect(first.body.items).toHaveLength(20);
    expect(second.body.items.length).toBeGreaterThanOrEqual(2);
    expect(first.body.meta).toMatchObject({ page: 1, pageSize: 20 });
    expect(first.body.meta.total).toBe(extraIds.length + 1);
    for (const item of first.body.items) {
      for (const forbidden of ['buyerName', 'description', 'budget', 'attachments', 'myBid']) {
        expect(item).not.toHaveProperty(forbidden);
      }
    }
  });

  it('sorts matches first for approved Artisan and exposes correct labels/bidCount', async () => {
    const [first, second] = await Promise.all([
      request(app).get('/api/v1/quote-requests?state=OPEN&page=1').set(auth(artisan)),
      request(app).get('/api/v1/quote-requests?state=OPEN&page=2').set(auth(artisan)),
    ]);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    const items = [...first.body.items, ...second.body.items];
    const matchingIndex = items.findIndex(({ id }: { id: string }) => id === matchingOpenId);
    const nonMatchingIndex = items.findIndex(({ id }: { id: string }) => id === nonMatchingOpenId);
    expect(matchingIndex).toBeGreaterThanOrEqual(0);
    expect(nonMatchingIndex).toBeGreaterThan(matchingIndex);
    expect(items[matchingIndex]).toMatchObject({ isMatch: true, hasMyBid: false });
    expect(items[nonMatchingIndex]).toMatchObject({
      isMatch: false,
      hasMyBid: true,
      bidCount: 7,
    });
    expect(first.headers['cache-control']).toBe('private, no-store');
  });

  it('paginates non-OPEN Artisan boards in the database', async () => {
    await Promise.all(Array.from({ length: 21 }, () => createRfq('EXPIRED')));
    const findMatches = vi.mocked(show.findMatchingRequestIds);
    const response = await request(app)
      .get('/api/v1/quote-requests?state=CLOSED&page=2')
      .set(auth(artisan));

    expect(response.status).toBe(200);
    expect(response.body.meta).toMatchObject({ page: 2, pageSize: 20, total: 24 });
    expect(response.body.items).toHaveLength(4);
    expect(findMatches).toHaveBeenCalledTimes(1);
    expect(findMatches.mock.calls[0]?.[1]).toHaveLength(4);
  });

  it('uses the real SHOW batch dependency without an RFQ-per-query N+1', async () => {
    vi.mocked(show.findMatchingRequestIds).mockImplementation(findMatchingRequestIds);
    const response = await request(app)
      .get('/api/v1/quote-requests?state=OPEN&page=1')
      .set(auth(artisan));
    expect(response.status).toBe(200);
    expect(show.findMatchingRequestIds).toHaveBeenCalledTimes(1);
    expect(
      response.body.items.find(({ id }: { id: string }) => id === matchingOpenId),
    ).toMatchObject({ isMatch: true });
  });

  it('rejects invalid filters with ERR-RFQ-01', async () => {
    const response = await request(app).get('/api/v1/quote-requests?state=DRAFT');
    expect(response.status).toBe(400);
    expect(response.body.code).toBe('ERR-RFQ-01');
  });
});

describe('TASK-RFQ-04 getQuoteRequest', () => {
  it('returns V8 Guest data without description or delivery deadline', async () => {
    const response = await request(app).get(`/api/v1/quote-requests/${matchingOpenId}`);
    expect(response.status).toBe(200);
    expect(response.body.viewerClass).toBe('V8');
    expect(response.body).not.toHaveProperty('description');
    expect(response.body).not.toHaveProperty('deliveryDeadline');
    expect(response.body).not.toHaveProperty('buyerName');
    expect(response.headers['cache-control']).toBe('no-cache');
  });

  it('returns V1 owner data and V7 other-Buyer data without leaking D4/D5', async () => {
    const [own, other] = await Promise.all([
      request(app).get(`/api/v1/quote-requests/${matchingOpenId}`).set(auth(owner)),
      request(app).get(`/api/v1/quote-requests/${matchingOpenId}`).set(auth(otherBuyer)),
    ]);
    expect(own.body).toMatchObject({ viewerClass: 'V1', buyerName: 'RFQ04 owner' });
    expect(own.body).toHaveProperty('buyerContact.email');
    expect(own.body).toHaveProperty('budget');
    expect(own.body.attachments).toEqual([
      expect.objectContaining({ id: attachmentId, kind: 'PDF' }),
    ]);
    expect(other.body.viewerClass).toBe('V7');
    expect(other.body).toHaveProperty('description');
    for (const forbidden of ['buyerName', 'budget', 'attachments', 'buyerContact']) {
      expect(other.body).not.toHaveProperty(forbidden);
    }
  });

  it('returns V4/V3/V2 only with the current Artisan bid and correct matching label', async () => {
    const [v4, v3, v2] = await Promise.all([
      request(app).get(`/api/v1/quote-requests/${matchingOpenId}`).set(auth(artisan)),
      request(app).get(`/api/v1/quote-requests/${nonMatchingOpenId}`).set(auth(artisan)),
      request(app).get(`/api/v1/quote-requests/${acceptedId}`).set(auth(artisan)),
    ]);
    expect(v4.body).toMatchObject({ viewerClass: 'V4', isMatch: true });
    expect(v4.body).not.toHaveProperty('myBid');
    expect(v3.body).toMatchObject({ viewerClass: 'V3', isMatch: false });
    expect(v3.body).toHaveProperty('myBid.unitPrice', 200_000);
    expect(v2.body).toMatchObject({ viewerClass: 'V2', isMatch: false });
    expect(v2.body).toHaveProperty('myBid.allotmentId');
    expect(v2.body).toHaveProperty('buyerContact.email');
    for (const response of [v3, v2]) expect(response.body).not.toHaveProperty('bids');
  });

  it('returns V5 admin on open RFQ without bid data and V6 on closed RFQ', async () => {
    const [v5, v6] = await Promise.all([
      request(app).get(`/api/v1/quote-requests/${nonMatchingOpenId}`).set(auth(admin)),
      request(app).get(`/api/v1/quote-requests/${deliveredId}`).set(auth(admin)),
    ]);
    expect(v5.body.viewerClass).toBe('V5');
    expect(v5.body).not.toHaveProperty('myBid');
    expect(v5.body).not.toHaveProperty('buyerContact');
    expect(v6.body.viewerClass).toBe('V6');
    expect(v6.body).toHaveProperty('buyerContact.email');
    expect(v6.body).not.toHaveProperty('bids');
  });

  it('conceals Draft and Admin-cancelled RFQs except for the SRS-authorized classes', async () => {
    const guestDraft = await request(app).get(`/api/v1/quote-requests/${draftId}`);
    const otherDraft = await request(app)
      .get(`/api/v1/quote-requests/${draftId}`)
      .set(auth(otherBuyer));
    const ownerDraft = await request(app).get(`/api/v1/quote-requests/${draftId}`).set(auth(owner));
    expect(guestDraft.body.code).toBe('ERR-RFQ-15');
    expect(otherDraft.body.code).toBe('ERR-RFQ-15');
    expect(ownerDraft.body.viewerClass).toBe('V1');

    const [guestCancelled, bidderCancelled, adminCancelled] = await Promise.all([
      request(app).get(`/api/v1/quote-requests/${adminCancelledId}`),
      request(app).get(`/api/v1/quote-requests/${adminCancelledId}`).set(auth(artisan)),
      request(app).get(`/api/v1/quote-requests/${adminCancelledId}`).set(auth(admin)),
    ]);
    expect(guestCancelled.body.code).toBe('ERR-RFQ-15');
    expect(bidderCancelled.body).toMatchObject({
      viewerClass: 'V3',
      cancelReason: 'Vi phạm quy định của sàn',
    });
    expect(adminCancelled.body.viewerClass).toBe('V6');
  });

  it('returns ERR-RFQ-15 for an invalid/nonexistent id', async () => {
    const malformed = await request(app).get('/api/v1/quote-requests/not-a-uuid');
    const missing = await request(app).get(`/api/v1/quote-requests/${randomUUID()}`);
    expect(malformed.status).toBe(404);
    expect(malformed.body.code).toBe('ERR-RFQ-15');
    expect(missing.status).toBe(404);
    expect(missing.body.code).toBe('ERR-RFQ-15');
  });

  it('keeps Guest cache isolated from an authenticated owner response', async ({ skip }) => {
    if (!redisUp) return skip('Redis is unavailable');
    const guest = await request(app).get(`/api/v1/quote-requests/${matchingOpenId}`);
    const ttl = await redis.ttl(`cache:rfq:guest:${matchingOpenId}`);
    const own = await request(app).get(`/api/v1/quote-requests/${matchingOpenId}`).set(auth(owner));
    expect(guest.body.viewerClass).toBe('V8');
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(60);
    expect(own.body.viewerClass).toBe('V1');
    expect(own.body.description).toBeDefined();
    expect(own.headers['cache-control']).toBe('private, no-store');
  });

  it('applies due expiry under a row lock before returning the read', async () => {
    const dueId = await createRfq('SENT', { bidClosesAt: days(-1), bidCount: 0 });
    const response = await request(app).get(`/api/v1/quote-requests/${dueId}`).set(auth(owner));
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('EXPIRED');
    expect(await prisma.quoteRequest.findUnique({ where: { id: dueId } })).toMatchObject({
      status: 'EXPIRED',
    });
    expect(
      await prisma.statusHistory.count({
        where: { quoteRequestId: dueId, transitionCode: 'ST-07' },
      }),
    ).toBe(1);
  });

  it('applies a due expiry once when concurrent GETs race', async () => {
    const dueId = await createRfq('SENT', { bidClosesAt: days(-1), bidCount: 0 });
    const responses = await Promise.all([
      request(app).get(`/api/v1/quote-requests/${dueId}`).set(auth(owner)),
      request(app).get(`/api/v1/quote-requests/${dueId}`).set(auth(owner)),
    ]);

    expect(responses.map(({ status }) => status)).toEqual([200, 200]);
    expect(responses.every(({ body }) => body.code !== 'ERR-RFQ-13')).toBe(true);
    expect(await prisma.quoteRequest.findUnique({ where: { id: dueId } })).toMatchObject({
      status: 'EXPIRED',
    });
    expect(
      await prisma.statusHistory.count({
        where: { quoteRequestId: dueId, transitionCode: 'ST-07' },
      }),
    ).toBe(1);
    expect(
      await prisma.notification.count({ where: { quoteRequestId: dueId, type: 'NTF_10' } }),
    ).toBe(1);
  });

  it('does not wait on a due request lock while applying read expiry', async () => {
    const dueId = await createRfq('SENT', { bidClosesAt: days(-1), bidCount: 0 });
    let releaseLock!: () => void;
    let signalLockAcquired!: () => void;
    const lockAcquired = new Promise<void>((resolve) => {
      signalLockAcquired = resolve;
    });
    const lockReleased = new Promise<void>((resolve) => {
      releaseLock = resolve;
    });
    const heldLock = withTx(async (tx) => {
      expect(await lockRow(tx, 'QuoteRequest', dueId)).toBe(true);
      signalLockAcquired();
      await lockReleased;
    });

    await lockAcquired;
    let response: { status: number; body: { code?: string; status?: string } };
    try {
      response = await request(app).get(`/api/v1/quote-requests/${dueId}`).set(auth(owner));
    } finally {
      releaseLock();
      await heldLock;
    }

    expect(response.status).toBe(200);
    expect(response.body.code).not.toBe('ERR-RFQ-13');
    expect(response.body.status).toBe('SENT');
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: dueId } })).toBe(0);

    const retry = await request(app).get(`/api/v1/quote-requests/${dueId}`).set(auth(owner));
    expect(retry.status).toBe(200);
    expect(retry.body.status).toBe('EXPIRED');
    expect(
      await prisma.statusHistory.count({
        where: { quoteRequestId: dueId, transitionCode: 'ST-07' },
      }),
    ).toBe(1);
  });
});

describe('TASK-RFQ-04 public interfaces and protected media boundary', () => {
  it('implements listOpenSummaries and countByStatus with real database data', async () => {
    const summaries = await rfq.listOpenSummaries(5);
    expect(summaries.length).toBeLessThanOrEqual(5);
    expect(summaries.every(({ isAcceptingBids }) => isAcceptingBids)).toBe(true);
    for (const summary of summaries) expect(summary).not.toHaveProperty('description');

    const counts = await rfq.countByStatus();
    const expected = await prisma.quoteRequest.count({ where: { status: 'ACCEPTED' } });
    expect(counts.ACCEPTED).toBe(expected);
    expect(Object.keys(counts)).toHaveLength(8);
  });

  it('registers the RFQ attachment resolver without exposing files to V7/V8', async () => {
    const resolver = media.getAccessResolver('QUOTE_REQUEST');
    expect(resolver).toBeDefined();
    await expect(resolver!(undefined, matchingOpenId)).resolves.toBe(false);
    await expect(resolver!({ id: otherBuyer.id, role: 'BUYER' }, matchingOpenId)).resolves.toBe(
      false,
    );
    await expect(resolver!({ id: owner.id, role: 'BUYER' }, matchingOpenId)).resolves.toBe(true);
    await expect(resolver!({ id: artisan.id, role: 'ARTISAN' }, matchingOpenId)).resolves.toBe(
      true,
    );
  });
});
