import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeAll, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { reviseBid } from '../../src/modules/bid';
import { acceptBids, SEVEN_DAYS } from '../../src/modules/rfq';
import { prisma } from '../../src/shared/db/prisma';
import { connectRedis, redis } from '../../src/shared/redis/client';
import { describeDb, resetDb } from '../../test/db';
import { fixtureId } from './seed.data';
import { runSeed } from './index';
import { rfqSeedPlan, seed as seedRfq } from './rfq.seed';
import { K7_WORKSHOP } from './seed.workshops';
import { DEMO_PASSWORD } from './show.seed';
import { addDays, bidClosesAt, diffDays, vnDate } from '../../src/shared/time/vn';

const app = createApp();
const requestId = (key: string) => fixtureId(`rfq:request:${key}`);
const fixtureRequestIds = rfqSeedPlan.requests.map(({ key }) => requestId(key));
const fixtureScope = { quoteRequestId: { in: fixtureRequestIds } };

async function buyerToken(email = rfqSeedPlan.buyerEmail): Promise<string> {
  const { body } = await request(app)
    .post('/api/v1/auth/login')
    .send({ email, password: DEMO_PASSWORD })
    .expect(200);
  return body.accessToken;
}

async function fixtureSnapshot() {
  const requests = await prisma.quoteRequest.findMany({
    where: { id: { in: fixtureRequestIds } },
    select: {
      id: true,
      buyerId: true,
      status: true,
      bidCount: true,
      allotmentCount: true,
      category: { select: { name: true } },
    },
    orderBy: { id: 'asc' },
  });
  const bids = await prisma.bid.findMany({
    where: fixtureScope,
    select: { id: true },
    orderBy: { id: 'asc' },
  });
  const bidIds = bids.map(({ id }) => id);
  const [versions, messages] = await Promise.all([
    prisma.bidVersion.findMany({
      where: { bidId: { in: bidIds } },
      select: { id: true, bidId: true, versionNo: true, quantity: true, unitPrice: true },
      orderBy: [{ bidId: 'asc' }, { versionNo: 'asc' }],
    }),
    prisma.message.findMany({ where: { bidId: { in: bidIds } }, select: { id: true } }),
  ]);
  const versionIds = versions.map(({ id }) => id);
  const messageIds = messages.map(({ id }) => id);
  const [allotments, progressCount, historyCount, messageCount, attachmentCount, batchLinks] =
    await Promise.all([
      prisma.allotment.findMany({
        where: fixtureScope,
        select: {
          id: true,
          bidId: true,
          artisanId: true,
          bidVersionNo: true,
          quantity: true,
          unitPrice: true,
          status: true,
          progressPercent: true,
        },
        orderBy: { id: 'asc' },
      }),
      prisma.allotmentProgress.count({ where: { allotment: fixtureScope } }),
      prisma.statusHistory.count({ where: fixtureScope }),
      prisma.message.count({ where: { id: { in: messageIds } } }),
      prisma.mediaAttachment.count({
        where: {
          OR: [
            { ownerType: 'QUOTE_REQUEST', ownerId: { in: fixtureRequestIds } },
            { ownerType: 'BID_VERSION', ownerId: { in: versionIds } },
            { ownerType: 'MESSAGE', ownerId: { in: messageIds } },
          ],
        },
      }),
      prisma.allotmentBatch.findMany({
        where: { allotment: fixtureScope },
        select: {
          allotmentId: true,
          batchId: true,
          batch: { select: { showroom: { select: { ownerId: true } } } },
        },
        orderBy: [{ allotmentId: 'asc' }, { batchId: 'asc' }],
      }),
    ]);
  const allotmentIds = allotments.map(({ id }) => id);
  const notificationCount = await prisma.notification.count({
    where: {
      OR: [
        { quoteRequestId: { in: fixtureRequestIds } },
        { targetId: { in: [...fixtureRequestIds, ...bidIds, ...allotmentIds] } },
      ],
    },
  });
  return {
    requests,
    bids,
    versions: versions.map(({ bidId, versionNo, quantity, unitPrice }) => ({
      bidId,
      versionNo,
      quantity,
      unitPrice,
    })),
    allotments,
    progressCount,
    historyCount,
    messageCount,
    attachmentCount,
    batchLinks,
    notificationCount,
  };
}

describeDb('TASK-RFQ-12 demo seed repeatability', () => {
  beforeAll(async () => {
    await connectRedis();
    expect(await redis.ping()).toBe('PONG');
    await runSeed(prisma);
  }, 180_000);

  it('persists the confirmed fixture categories and preserves unrelated defaults', async () => {
    const expected = rfqSeedPlan.requests.flatMap(({ key, categoryName }) =>
      categoryName ? [{ key, categoryName }] : [],
    );
    const fixtures = await prisma.quoteRequest.findMany({
      where: { id: { in: fixtureRequestIds } },
      select: { id: true, category: { select: { id: true, name: true } } },
    });
    const categories = new Map(fixtures.map(({ id, category }) => [id, category]));

    expect(expected).toHaveLength(11);
    for (const { key, categoryName } of expected) {
      const category = await prisma.category.findUniqueOrThrow({ where: { name: categoryName } });
      expect(categories.get(requestId(key)), key).toEqual({ id: category.id, name: category.name });
    }
    for (const key of ['sent-1', 'bidding-3', 'bidding-4', 'accepted-2', 'delivered-1']) {
      expect(categories.get(requestId(key))?.name, key).toBe('Quạt giấy');
    }
    expect(categories.get(requestId('k3-5000'))?.name).toBe('Quạt quà tặng in logo');
  });

  it('returns the correct fixture categories on the marketplace, detail, and Buyer listing', async () => {
    const bamboo = await prisma.category.findUniqueOrThrow({ where: { name: 'Quạt nan tre' } });
    const fabric = await prisma.category.findUniqueOrThrow({ where: { name: 'Quạt vải / lụa' } });
    const performance = await prisma.category.findUniqueOrThrow({
      where: { name: 'Quạt biểu diễn (múa)' },
    });
    const openFixtures = [
      ['sent-2', bamboo],
      ['sent-3', performance],
      ['board-3-days', fabric],
      ['board-20-days', bamboo],
      ['board-26-days', fabric],
    ] as const;
    const token = await buyerToken();
    const board = await request(app).get('/api/v1/quote-requests').expect(200);
    const ownSent = await request(app)
      .get('/api/v1/me/quote-requests?status=SENT')
      .auth(token, { type: 'bearer' })
      .expect(200);

    for (const [key, { id, name }] of openFixtures) {
      const item = { id: requestId(key), category: { id, name } };
      expect(board.body.items).toContainEqual(expect.objectContaining(item));
      expect(ownSent.body.items).toContainEqual(expect.objectContaining(item));
      const detail = await request(app).get(`/api/v1/quote-requests/${item.id}`).expect(200);
      expect(detail.body).toMatchObject(item);
    }
    for (const key of [
      'draft-2',
      'sent-4',
      'production-1',
      'production-3',
      'expired-sent',
      'expired-bidding',
    ]) {
      expect(board.body.items).not.toContainEqual(expect.objectContaining({ id: requestId(key) }));
    }
    const filtered = await request(app)
      .get('/api/v1/quote-requests')
      .query({ categoryId: bamboo.id })
      .expect(200);
    expect(filtered.body.items).toEqual(
      expect.arrayContaining(
        ['sent-2', 'board-20-days'].map((key) =>
          expect.objectContaining({
            id: requestId(key),
            category: { id: bamboo.id, name: bamboo.name },
          }),
        ),
      ),
    );
    expect(filtered.body.items).toHaveLength(2);

    const draftId = requestId('draft-2');
    const draftPath = `/api/v1/quote-requests/${draftId}`;
    await request(app).get(draftPath).expect(404);
    const otherToken = await buyerToken('buyer2@demo.vcraft.vn');
    await request(app).get(draftPath).auth(otherToken, { type: 'bearer' }).expect(404);
    const otherDrafts = await request(app)
      .get('/api/v1/me/quote-requests?status=DRAFT')
      .auth(otherToken, { type: 'bearer' })
      .expect(200);
    expect(otherDrafts.body.items).not.toContainEqual(expect.objectContaining({ id: draftId }));
    const draft = { id: draftId, category: { id: fabric.id, name: fabric.name } };
    const detail = await request(app).get(draftPath).auth(token, { type: 'bearer' }).expect(200);
    const ownDrafts = await request(app)
      .get('/api/v1/me/quote-requests?status=DRAFT')
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(detail.body).toMatchObject(draft);
    expect(ownDrafts.body.items).toContainEqual(expect.objectContaining(draft));
  });

  it('reports the missing category and fixture before replacing seeded data', async () => {
    const category = await prisma.category.findUniqueOrThrow({
      where: { name: 'Quạt biểu diễn (múa)' },
    });
    await prisma.category.update({
      where: { id: category.id },
      data: { name: 'Temporary category' },
    });
    try {
      await expect(seedRfq(prisma)).rejects.toThrow(
        'Missing category "Quạt biểu diễn (múa)" for RFQ fixture "sent-3".',
      );
      await expect(
        prisma.quoteRequest.count({ where: { id: { in: fixtureRequestIds } } }),
      ).resolves.toBe(26);
    } finally {
      await prisma.category.update({ where: { id: category.id }, data: { name: category.name } });
    }
  });

  it('records the cancellation actor, reason and timestamp for both fixtures', async () => {
    const admin = await prisma.user.findUniqueOrThrow({ where: { email: 'admin1@vcraft.local' } });
    const token = await buyerToken();
    expect(admin.role).toBe('ADMIN');
    for (const [key, code, actorId, cancelledBy] of [
      ['cancelled-buyer', 'ST-05', rfqSeedPlan.buyerId, 'BUYER'],
      ['cancelled-admin', 'ST-06', admin.id, 'ADMIN'],
    ] as const) {
      const id = requestId(key);
      const row = await prisma.quoteRequest.findUniqueOrThrow({ where: { id } });
      const history = await prisma.statusHistory.findMany({
        where: { quoteRequestId: id, transitionCode: code },
      });
      expect(history).toEqual([
        expect.objectContaining({ actorId, fromStatus: 'BIDDING', toStatus: 'CANCELLED' }),
      ]);
      const [cancellation] = history;
      expect(row).toMatchObject({
        status: 'CANCELLED',
        cancelledBy,
        cancelledAt: cancellation?.createdAt,
      });
      expect(row.cancelledAt?.getTime()).toBeGreaterThanOrEqual(row.postedAt!.getTime());
      expect(cancellation?.reason).toBe(row.cancelReason);
      if (cancelledBy === 'ADMIN') {
        expect(row.cancelReason?.length).toBeGreaterThanOrEqual(10);
        const response = await request(app)
          .get(`/api/v1/quote-requests/${id}/history`)
          .auth(token, { type: 'bearer' })
          .expect(200);
        expect(response.body.items).toContainEqual(
          expect.objectContaining({
            transitionCode: code,
            actorName: admin.displayName,
            reason: row.cancelReason,
            createdAt: row.cancelledAt?.toISOString(),
          }),
        );
      } else {
        expect(row.cancelReason).toBeNull();
      }
    }
  });

  it('expires a Sent fixture without bids and voids the Bidding fixture at the seven-day threshold', async () => {
    for (const [key, code, status, count, gracePeriod] of [
      ['expired-sent', 'ST-07', 'SENT', 0, 0],
      ['expired-bidding', 'ST-08', 'BIDDING', 1, SEVEN_DAYS],
    ] as const) {
      const id = requestId(key);
      const row = await prisma.quoteRequest.findUniqueOrThrow({
        where: { id },
        include: { bids: true, histories: true },
      });
      expect(row).toMatchObject({ status: 'EXPIRED', bidCount: count });
      expect(row.expiredAt?.getTime()).toBeGreaterThanOrEqual(
        row.bidClosesAt!.getTime() + gracePeriod,
      );
      expect(row.bidClosesAt).toEqual(bidClosesAt(row.bidDeadline!.toISOString().slice(0, 10)));
      expect(diffDays(vnDate(row.postedAt!), row.bidDeadline!.toISOString().slice(0, 10))).toBe(14);
      expect(row.histories.filter(({ transitionCode }) => transitionCode === code)).toEqual([
        expect.objectContaining({ fromStatus: status, toStatus: 'EXPIRED', actorId: null }),
      ]);
      expect(row.histories.filter(({ transitionCode }) => transitionCode === 'ST-03')).toHaveLength(
        count,
      );
      expect(row.bids.map(({ status: bidStatus }) => bidStatus)).toEqual(
        count === 0 ? [] : ['VOID'],
      );
      expect(row.histories.filter(({ transitionCode }) => transitionCode === 'ST-18')).toEqual(
        row.bids.map(({ id: entityId }) =>
          expect.objectContaining({
            entityId,
            fromStatus: 'SUBMITTED',
            toStatus: 'VOID',
            actorId: null,
          }),
        ),
      );
      const detail = await request(app).get(`/api/v1/quote-requests/${id}`).expect(200);
      expect(detail.body).toMatchObject({ status: 'EXPIRED', bidCount: count });
    }
  });

  it('formats the description quantity in Vietnamese and stores the quantity as a number', async () => {
    for (const [key, quantity, formatted] of [
      ['production-1', 1_000, '1.000'],
      ['sent-1', 250, '250'],
    ] as const) {
      const row = await prisma.quoteRequest.findUniqueOrThrow({ where: { id: requestId(key) } });
      expect(row.quantity).toBe(quantity);
      expect(row.description).toMatch(`Đơn sỉ ${formatted} chiếc.`);
    }
  });

  it('keeps board deadlines and posting history consistent with Vietnam calendar days', async () => {
    const today = vnDate();
    for (const [key, remainingDays, postedDaysAgo] of [
      ['board-1-day', 1, 4],
      ['board-3-days', 3, 4],
      ['board-20-days', 20, 4],
      ['board-26-days', 26, 4],
    ] as const) {
      const id = fixtureId(`rfq:request:${key}`);
      const row = await prisma.quoteRequest.findUniqueOrThrow({ where: { id } });
      const history = await prisma.statusHistory.findMany({
        where: { quoteRequestId: id },
        orderBy: { createdAt: 'asc' },
      });
      expect(row.status).toBe('SENT');
      expect(row.bidCount).toBe(0);
      expect(row.bidDeadline?.toISOString().slice(0, 10)).toBe(addDays(today, remainingDays));
      expect(row.bidClosesAt).toEqual(bidClosesAt(addDays(today, remainingDays)));
      expect(history.map(({ transitionCode }) => transitionCode)).toEqual(['ST-01', 'ST-02']);
      expect(history[1]?.createdAt).toEqual(row.postedAt);
      const postedToDeadlineDays = diffDays(
        vnDate(row.postedAt!),
        row.bidDeadline!.toISOString().slice(0, 10),
      );
      expect(postedToDeadlineDays).toBe(postedDaysAgo + remainingDays);
      expect(postedToDeadlineDays).toBeLessThanOrEqual(30);
    }
    const activeBoardRequests = await prisma.quoteRequest.count({
      where: {
        id: {
          in: ['board-1-day', 'board-3-days', 'board-20-days', 'board-26-days'].map((key) =>
            fixtureId(`rfq:request:${key}`),
          ),
        },
        status: { in: ['SENT', 'BIDDING'] },
        bidClosesAt: { gt: new Date() },
      },
    });
    expect(activeBoardRequests).toBeGreaterThanOrEqual(3);
  });

  it('recreates the same fixture when seeded repeatedly', async () => {
    const initial = await fixtureSnapshot();
    expect(initial.requests).toHaveLength(26);
    expect(initial.bids).toHaveLength(rfqSeedPlan.bidCount);
    expect(initial.versions).toHaveLength(rfqSeedPlan.versionCount);
    expect(initial.allotments).toHaveLength(rfqSeedPlan.allotmentCount);
    const handedOverOrDeliveredAllotments = await prisma.allotment.findMany({
      where: {
        quoteRequestId: fixtureScope.quoteRequestId,
        status: { in: ['HANDED_OVER', 'DELIVERED'] },
      },
      include: { batches: { include: { batch: { include: { showroom: true } } } } },
    });

    expect(handedOverOrDeliveredAllotments).toHaveLength(5);
    expect(
      handedOverOrDeliveredAllotments.every(
        ({ batches, artisanId }) =>
          batches.length >= 1 &&
          batches.every(
            ({ batch }) =>
              batch.showroom.ownerId === artisanId && batch.showroom.status === 'PUBLISHED',
          ),
      ),
    ).toBe(true);
    const completedProgress = await prisma.allotmentProgress.findMany({
      where: { allotment: fixtureScope, percent: 100 },
      select: { note: true },
    });
    expect(completedProgress.length).toBeGreaterThan(0);
    expect(
      completedProgress.every(({ note }) => /Đã hoàn thành|Đã bàn giao/.test(note ?? '')),
    ).toBe(true);
    expect(
      completedProgress.every(({ note }) => !/đang vẽ|đang hoàn thiện/i.test(note ?? '')),
    ).toBe(true);
    const k3 = await prisma.quoteRequest.findUniqueOrThrow({
      where: { id: fixtureId('rfq:request:k3-5000') },
      include: { category: true },
    });
    expect(k3.category?.name).toBe('Quạt quà tặng in logo');
    const submittedLockedArtisanBids = await prisma.bid.count({
      where: { artisan: { status: 'LOCKED' }, status: 'SUBMITTED' },
    });
    expect(submittedLockedArtisanBids).toBe(0);

    await runSeed(prisma);

    expect(await fixtureSnapshot()).toEqual(initial);
  }, 180_000);

  it('restores K3 and the full RFQ fixture after a bid revision and acceptance', async () => {
    const initial = await fixtureSnapshot();
    const k3RequestId = fixtureId('rfq:request:k3-5000');
    const bids = await prisma.bid.findMany({
      where: { quoteRequestId: k3RequestId, status: 'SUBMITTED' },
      include: { versions: true },
    });
    const threeThousandBid = bids.find((bid) =>
      bid.versions.some(
        ({ versionNo, quantity }) => versionNo === bid.currentVersion && quantity === 3_000,
      ),
    );
    expect(threeThousandBid).toBeDefined();
    const currentVersion = threeThousandBid!.versions.find(
      ({ versionNo }) => versionNo === threeThousandBid!.currentVersion,
    )!;
    await reviseBid(threeThousandBid!.artisanId, threeThousandBid!.id, {
      baseVersion: currentVersion.versionNo,
      unitPrice: currentVersion.unitPrice - 100,
      quantity: currentVersion.quantity,
      completionDate: currentVersion.completionDate.toISOString().slice(0, 10),
      note: currentVersion.note ?? '',
    });

    const revisedBids = await prisma.bid.findMany({
      where: { quoteRequestId: k3RequestId, status: 'SUBMITTED' },
      include: { versions: true },
    });
    const choices = revisedBids.flatMap((bid) => {
      const current = bid.versions.find(({ versionNo }) => versionNo === bid.currentVersion);
      if (!current || (current.quantity !== 2_000 && current.quantity !== 3_000)) return [];
      return [{ bidId: bid.id, seenVersion: bid.currentVersion }];
    });
    expect(choices).toHaveLength(2);
    await acceptBids(rfqSeedPlan.buyerId, k3RequestId, { selections: choices });

    const demoMessageId = randomUUID();
    const fixtureMedia = await prisma.mediaAsset.findFirstOrThrow({ select: { id: true } });
    await prisma.message.create({
      data: {
        id: demoMessageId,
        bidId: bids[0]!.id,
        senderId: rfqSeedPlan.buyerId,
        content: 'Temporary demo negotiation message',
      },
    });
    await prisma.mediaAttachment.create({
      data: {
        mediaId: fixtureMedia.id,
        ownerType: 'MESSAGE',
        ownerId: demoMessageId,
      },
    });
    const productionAllotment = await prisma.allotment.findFirstOrThrow({
      where: { quoteRequestId: fixtureId('rfq:request:production-1') },
    });
    await prisma.allotmentProgress.create({
      data: {
        allotmentId: productionAllotment.id,
        percent: 75,
        note: 'Temporary demo progress update',
      },
    });
    const productionAllotmentWithoutBatch = await prisma.allotment.findFirstOrThrow({
      where: {
        quoteRequestId: fixtureId(`rfq:request:${rfqSeedPlan.k7.allotmentRequestKey}`),
        status: 'IN_PRODUCTION',
      },
      include: { batches: { select: { batchId: true } } },
    });
    const additionalBatch = await prisma.batch.findFirst({
      where: {
        id: { notIn: productionAllotmentWithoutBatch.batches.map(({ batchId }) => batchId) },
        showroom: { ownerId: productionAllotmentWithoutBatch.artisanId, status: 'PUBLISHED' },
      },
      select: { id: true },
    });
    expect(additionalBatch).toBeDefined();
    await prisma.allotmentBatch.create({
      data: {
        allotmentId: productionAllotmentWithoutBatch.id,
        batchId: additionalBatch!.id,
      },
    });

    const afterDemo = await fixtureSnapshot();
    expect(afterDemo.versions).toHaveLength(initial.versions.length + 1);
    expect(afterDemo.allotments).toHaveLength(initial.allotments.length + 2);
    expect(afterDemo.messageCount).toBe(initial.messageCount + 1);
    expect(afterDemo.attachmentCount).toBe(initial.attachmentCount + 1);
    expect(afterDemo.progressCount).toBe(initial.progressCount + 1);
    expect(afterDemo.batchLinks).toHaveLength(initial.batchLinks.length + 1);
    expect(afterDemo.historyCount).toBeGreaterThan(initial.historyCount);
    expect(afterDemo.notificationCount).toBeGreaterThan(initial.notificationCount);
    expect(afterDemo.requests.find(({ id }) => id === k3RequestId)?.status).toBe('ACCEPTED');

    await runSeed(prisma);

    const restored = await fixtureSnapshot();
    expect(restored).toEqual(initial);
    const restoredK3 = restored.requests.find(({ id }) => id === k3RequestId);
    expect(restoredK3).toMatchObject({
      buyerId: rfqSeedPlan.buyerId,
      status: 'BIDDING',
      bidCount: 3,
      allotmentCount: 0,
    });
  }, 180_000);

  it('reassigns an existing fixture from an old Buyer to buyer1 during reseed', async () => {
    const buyer2 = await prisma.user.findUniqueOrThrow({
      where: { email: 'buyer2@demo.vcraft.vn' },
    });
    const k3RequestId = fixtureId('rfq:request:k3-5000');
    await prisma.quoteRequest.update({
      where: { id: k3RequestId },
      data: { buyerId: buyer2.id },
    });

    await runSeed(prisma);

    const fixtureBuyerIds = await prisma.quoteRequest.findMany({
      where: { id: { in: fixtureRequestIds } },
      select: { buyerId: true },
    });
    expect(fixtureBuyerIds).toHaveLength(rfqSeedPlan.requests.length);
    expect(fixtureBuyerIds.every(({ buyerId }) => buyerId === rfqSeedPlan.buyerId)).toBe(true);
  }, 180_000);

  it('preserves records outside the fixture and keeps immutable log triggers active', async () => {
    const outsideRequestId = randomUUID();
    const outsideNotificationId = randomUUID();
    const k3RequestId = fixtureId('rfq:request:k3-5000');
    const buyer = await prisma.user.findUniqueOrThrow({ where: { id: rfqSeedPlan.buyerId } });
    await prisma.quoteRequest.create({
      data: { id: outsideRequestId, buyerId: buyer.id, title: 'Unrelated RFQ sentinel' },
    });
    await prisma.notification.create({
      data: {
        id: outsideNotificationId,
        recipientId: buyer.id,
        type: 'NTF_01',
        summary: 'Unrelated RFQ sentinel',
        targetType: 'QUOTE_REQUEST',
        targetId: outsideRequestId,
        quoteRequestId: outsideRequestId,
      },
    });
    const audit = await prisma.auditLog.create({
      data: {
        actorId: buyer.id,
        action: 'RFQ_CANCEL_VIOLATION',
        targetType: 'QUOTE_REQUEST',
        targetId: k3RequestId,
        targetLabel: 'RFQ fixture audit sentinel',
      },
    });

    await runSeed(prisma);

    expect(await prisma.quoteRequest.findUnique({ where: { id: outsideRequestId } })).toMatchObject(
      {
        id: outsideRequestId,
        buyerId: buyer.id,
        status: 'DRAFT',
      },
    );
    expect(
      await prisma.notification.findUnique({ where: { id: outsideNotificationId } }),
    ).toBeTruthy();
    expect(await prisma.auditLog.findUnique({ where: { id: audit.id } })).toBeTruthy();

    const history = await prisma.statusHistory.findFirstOrThrow({
      where: { quoteRequestId: k3RequestId },
    });
    await expect(prisma.statusHistory.deleteMany({ where: { id: history.id } })).rejects.toThrow(
      'StatusHistory is append-only',
    );
    await expect(prisma.auditLog.deleteMany({ where: { id: audit.id } })).rejects.toThrow(
      'AuditLog is append-only',
    );

    await prisma.notification.delete({ where: { id: outsideNotificationId } });
    await prisma.quoteRequest.delete({ where: { id: outsideRequestId } });
  }, 180_000);

  it('restores the K7 bids, Hoa An workshop, and allotment mapping', async () => {
    const requestIds = rfqSeedPlan.k7.submittedRequestKeys.map((key) =>
      fixtureId(`rfq:request:${key}`),
    );
    const submittedBids = await prisma.bid.findMany({
      where: {
        artisanId: rfqSeedPlan.k7.artisanId,
        status: 'SUBMITTED',
      },
      include: {
        versions: true,
        quoteRequest: { select: { buyerId: true } },
      },
    });
    expect(submittedBids).toHaveLength(2);
    expect(submittedBids.map(({ quoteRequestId }) => quoteRequestId).sort()).toEqual(
      [...requestIds].sort(),
    );
    expect(
      submittedBids.every(({ quoteRequest }) => quoteRequest.buyerId === rfqSeedPlan.buyerId),
    ).toBe(true);
    expect(
      submittedBids.every(({ currentVersion, versions }) =>
        versions.some(({ versionNo }) => versionNo === currentVersion),
      ),
    ).toBe(true);

    const workshop = await prisma.user.findUniqueOrThrow({
      where: { id: rfqSeedPlan.k7.artisanId },
      include: { artisanProfile: true, showroom: true },
    });
    expect(workshop).toMatchObject({
      email: rfqSeedPlan.k7.email,
      role: 'ARTISAN',
      status: 'ACTIVE',
      artisanProfile: { status: 'APPROVED' },
      showroom: {
        id: rfqSeedPlan.k7.showroomId,
        ownerId: rfqSeedPlan.k7.artisanId,
        slug: rfqSeedPlan.k7.workshopSlug,
        status: 'PUBLISHED',
      },
    });

    const k7Allotments = await prisma.allotment.findMany({
      where: {
        artisanId: rfqSeedPlan.k7.artisanId,
        quoteRequestId: fixtureId(`rfq:request:${rfqSeedPlan.k7.allotmentRequestKey}`),
      },
      include: { bid: { include: { versions: true } }, quoteRequest: true },
    });
    expect(k7Allotments).toHaveLength(1);
    const allotment = k7Allotments[0]!;
    const selectedVersion = allotment.bid.versions.find(
      ({ versionNo }) => versionNo === allotment.bidVersionNo,
    );
    expect(allotment.artisanId).toBe(rfqSeedPlan.k7.artisanId);
    expect(allotment.bid.acceptedVersion).toBe(allotment.bidVersionNo);
    expect(allotment.quoteRequest.buyerId).toBe(rfqSeedPlan.buyerId);
    expect(selectedVersion).toMatchObject({
      quantity: allotment.quantity,
      unitPrice: allotment.unitPrice,
    });

    const readWork = () =>
      prisma.quoteRequest.findUniqueOrThrow({
        where: { id: allotment.quoteRequestId },
        select: {
          status: true,
          allotments: { orderBy: { id: 'asc' } },
          histories: { orderBy: { transitionCode: 'asc' } },
        },
      });
    const before = await readWork();
    expect(before.status).toBe('IN_PRODUCTION');
    expect(allotment).toMatchObject({ status: 'IN_PRODUCTION', handedOverAt: null });
    expect(before.allotments.filter(({ status }) => status === 'HANDED_OVER')).toHaveLength(1);
    expect(
      before.histories
        .filter(({ entityId }) => entityId === allotment.id)
        .map(({ transitionCode }) => transitionCode),
    ).toEqual(['ST-19', 'ST-20']);

    const { body: admin } = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'admin1@vcraft.local',
        password: process.env.SEED_ADMIN_PASSWORD ?? 'admin2026',
      })
      .expect(200);
    const { body: artisan } = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: workshop.email, password: DEMO_PASSWORD })
      .expect(200);
    const batch = await prisma.batch.findUniqueOrThrow({
      where: { id: fixtureId(`batch:workshop:${K7_WORKSHOP.slug}:${K7_WORKSHOP.batch}`) },
      select: { code: true },
    });
    const tracePath = `/api/v1/trace/${batch.code}`;
    const { body: traceBefore } = await request(app).get(tracePath).expect(200);
    const adminPath = `/api/v1/admin/users/${workshop.id}`;
    await request(app)
      .post(`${adminPath}/lock`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ reason: 'Temporarily lock the K7 fixture account.' })
      .expect(200);
    expect(await readWork()).toEqual(before);
    await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${artisan.accessToken}`)
      .expect(401);
    const { body: traceLocked } = await request(app).get(tracePath).expect(200);
    expect(traceLocked.showroom.isSuspended).toBe(true);
    expect(traceLocked.milestones).toEqual(traceBefore.milestones);

    await request(app)
      .post(`${adminPath}/unlock`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .expect(200);
    expect(await readWork()).toEqual(before);
    const k7BidsAfterUnlock = await prisma.bid.findMany({
      where: { id: { in: submittedBids.map(({ id }) => id) } },
      select: { status: true },
    });
    expect(k7BidsAfterUnlock.map(({ status }) => status)).toEqual(['WITHDRAWN', 'WITHDRAWN']);
    const { body: traceUnlocked } = await request(app).get(tracePath).expect(200);
    expect(traceUnlocked.showroom.isSuspended).toBe(false);
    expect(traceUnlocked.milestones).toEqual(traceBefore.milestones);
  }, 180_000);

  it('seeds and reseeds the perf profile from an empty database with valid handed-over batches', async () => {
    const previousProfile = process.env.SEED_PROFILE;
    process.env.SEED_PROFILE = 'perf';
    try {
      await resetDb();
      await runSeed(prisma);

      const handedOverOrDeliveredAllotments = await prisma.allotment.findMany({
        where: { status: { in: ['HANDED_OVER', 'DELIVERED'] } },
        include: {
          batches: { include: { batch: { include: { showroom: true, product: true } } } },
        },
      });
      expect(handedOverOrDeliveredAllotments).toHaveLength(5);
      expect(
        handedOverOrDeliveredAllotments.every(
          ({ batches, artisanId }) =>
            batches.length >= 1 &&
            batches.every(
              ({ batch }) =>
                batch.showroom.ownerId === artisanId &&
                batch.showroom.status === 'PUBLISHED' &&
                batch.product.showroomId === batch.showroomId,
            ),
        ),
      ).toBe(true);
      const firstPass = await fixtureSnapshot();

      await runSeed(prisma);

      expect(await fixtureSnapshot()).toEqual(firstPass);
    } finally {
      if (previousProfile === undefined) delete process.env.SEED_PROFILE;
      else process.env.SEED_PROFILE = previousProfile;
    }
  }, 180_000);
});
