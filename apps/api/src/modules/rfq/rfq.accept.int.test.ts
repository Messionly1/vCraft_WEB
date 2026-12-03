import { randomBytes, randomUUID } from 'node:crypto';
import type { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import { prisma } from '../../shared/db/prisma';
import { withRequestLock } from '../../shared/db/tx';
import { redis } from '../../shared/redis/client';
import { addDays, bidClosesAt, vnDate } from '../../shared/time/vn';
import { transition } from './rfq.state';

const app = createApp();
const requestIds: string[] = [];
const userIds: string[] = [];
let dbUp = false;
let buyerId: string;
let buyerToken: string;
let otherBuyerToken: string;
let adminToken: string;
const artisans: Array<{ id: string; token: string; name: string }> = [];

async function identity(role: Role, label: string) {
  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      passwordHash: 'unused',
      role,
      displayName: label,
      phone: role === 'BUYER' ? '0912345678' : undefined,
    },
  });
  userIds.push(user.id);
  if (role === 'ARTISAN') {
    const nationalId = randomUUID().replace(/\D/g, '').padEnd(12, '0').slice(0, 12);
    await prisma.artisanProfile.create({
      data: {
        userId: user.id,
        status: 'APPROVED',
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
        slug: `rfq07-${randomUUID().slice(0, 8)}`,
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
    name: label,
  };
}

async function scenario(bidSpecs: Array<{ status?: 'SUBMITTED' | 'WITHDRAWN'; quantity: number }>) {
  const deadline = addDays(vnDate(), 5);
  const requestRow = await prisma.quoteRequest.create({
    data: {
      buyerId,
      title: `RFQ-07 acceptance ${randomUUID().slice(0, 8)}`,
      quantity: 500,
      description: 'Yêu cầu đặt quạt giấy thủ công theo mẫu dành cho sự kiện.',
      bidDeadline: new Date(`${deadline}T00:00:00.000Z`),
      bidClosesAt: bidClosesAt(deadline),
      deliveryDeadline: new Date(`${addDays(deadline, 14)}T00:00:00.000Z`),
      postedAt: new Date(),
    },
  });
  requestIds.push(requestRow.id);
  const bidIds: string[] = [];
  await prisma.$transaction(async (tx) => {
    await transition(tx, {
      code: 'ST-01',
      entityType: 'QUOTE_REQUEST',
      entityId: requestRow.id,
      quoteRequestId: requestRow.id,
      actorId: buyerId,
    });
    await transition(tx, {
      code: 'ST-02',
      entityType: 'QUOTE_REQUEST',
      entityId: requestRow.id,
      quoteRequestId: requestRow.id,
      actorId: buyerId,
    });
    await transition(tx, {
      code: 'ST-03',
      entityType: 'QUOTE_REQUEST',
      entityId: requestRow.id,
      quoteRequestId: requestRow.id,
      actorId: artisans[0]!.id,
    });
    for (const [index, spec] of bidSpecs.entries()) {
      const artisan = artisans[index]!;
      const bid = await tx.bid.create({
        data: {
          quoteRequestId: requestRow.id,
          artisanId: artisan.id,
          versions: {
            create: {
              versionNo: 1,
              unitPrice: 10_000 + index * 1_000,
              quantity: spec.quantity,
              completionDate: new Date(`${addDays(deadline, 4)}T00:00:00.000Z`),
              note: 'Woven paper fan specification',
            },
          },
        },
      });
      bidIds.push(bid.id);
      await transition(tx, {
        code: 'ST-12',
        entityType: 'BID',
        entityId: bid.id,
        quoteRequestId: requestRow.id,
        actorId: artisan.id,
      });
      if (spec.status === 'WITHDRAWN') {
        await transition(tx, {
          code: 'ST-14',
          entityType: 'BID',
          entityId: bid.id,
          quoteRequestId: requestRow.id,
          actorId: artisan.id,
        });
      }
    }
  });
  await prisma.quoteRequest.update({
    where: { id: requestRow.id },
    data: { bidCount: bidSpecs.filter((spec) => spec.status !== 'WITHDRAWN').length },
  });
  return { requestRow, bidIds };
}

async function accept(
  id: string,
  token: string,
  selections: Array<{ bidId: string; seenVersion: number }>,
) {
  return request(app)
    .post(`/api/v1/quote-requests/${id}/accept`)
    .set('Authorization', `Bearer ${token}`)
    .send({ selections });
}

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  if (!dbUp) return;
  const buyer = await identity('BUYER', 'RFQ-07 buyer');
  const otherBuyer = await identity('BUYER', 'RFQ-07 other buyer');
  const admin = await identity('ADMIN', 'RFQ-07 admin');
  buyerId = buyer.id;
  buyerToken = buyer.token;
  otherBuyerToken = otherBuyer.token;
  adminToken = admin.token;
  for (let index = 0; index < 4; index += 1) {
    artisans.push(await identity('ARTISAN', `RFQ-07 artisan ${index + 1}`));
  }
});

afterAll(async () => {
  try {
    if (dbUp) {
      await prisma.notification.deleteMany({ where: { recipientId: { in: userIds } } });
      await prisma.allotment.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.bidVersion.deleteMany({
        where: { bid: { quoteRequestId: { in: requestIds } } },
      });
      await prisma.bid.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.quoteRequest.deleteMany({ where: { id: { in: requestIds } } });
      await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.showroom.deleteMany({ where: { ownerId: { in: userIds } } });
      await prisma.artisanProfile.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
  } finally {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  }
});

describe('TASK-RFQ-07 accept bids', () => {
  it('atomically accepts the chosen versions, rejects remaining Submitted bids, and opens contact only to winners', async ({
    skip,
  }) => {
    if (!dbUp) return skip('PostgreSQL is unavailable');
    const { requestRow, bidIds } = await scenario([
      { quantity: 300 },
      { quantity: 200 },
      { quantity: 100 },
      { status: 'WITHDRAWN', quantity: 150 },
    ]);
    const bids = await prisma.bid.findMany({ where: { id: { in: bidIds } } });
    const bidById = new Map(bids.map((bid) => [bid.id, bid]));
    const result = await accept(
      requestRow.id,
      buyerToken,
      bidIds.slice(0, 2).map((bidId) => ({ bidId, seenVersion: 1 })),
    );
    expect(result.status).toBe(200);
    expect(result.body.request).toMatchObject({
      status: 'ACCEPTED',
      acceptedAt: expect.any(String),
      bidCount: 3,
      allotmentCount: 2,
    });
    expect(result.body.allotments).toHaveLength(2);
    expect(
      result.body.allotments.map((item: { quantity: number }) => item.quantity).sort(),
    ).toEqual([200, 300]);
    expect(
      result.body.allotments.every((item: { artisan?: { slug?: string } }) => item.artisan?.slug),
    ).toBe(true);
    expect(bidIds.map((id) => bidById.get(id)?.id)).toHaveLength(4);
    expect(await prisma.bid.findUniqueOrThrow({ where: { id: bidIds[0] } })).toMatchObject({
      status: 'ACCEPTED',
      acceptedVersion: 1,
    });
    expect(await prisma.bid.findUniqueOrThrow({ where: { id: bidIds[1] } })).toMatchObject({
      status: 'ACCEPTED',
      acceptedVersion: 1,
    });
    expect(await prisma.bid.findUniqueOrThrow({ where: { id: bidIds[2] } })).toMatchObject({
      status: 'REJECTED',
    });
    expect(await prisma.bid.findUniqueOrThrow({ where: { id: bidIds[3] } })).toMatchObject({
      status: 'WITHDRAWN',
    });
    const allotments = await prisma.allotment.findMany({
      where: { quoteRequestId: requestRow.id },
    });
    const allotmentsByBid = new Map(allotments.map((item) => [item.bidId, item]));
    for (const [index, bidId] of bidIds.slice(0, 2).entries()) {
      expect(allotmentsByBid.get(bidId)).toMatchObject({
        bidVersionNo: 1,
        quantity: [300, 200][index],
        unitPrice: 10_000 + index * 1_000,
        committedDate: new Date(`${addDays(vnDate(), 9)}T00:00:00.000Z`),
      });
    }
    expect(
      await prisma.statusHistory.count({
        where: {
          quoteRequestId: requestRow.id,
          transitionCode: { in: ['ST-09', 'ST-16', 'ST-17', 'ST-19'] },
        },
      }),
    ).toBe(6);
    expect(
      await prisma.statusHistory.findMany({
        where: {
          quoteRequestId: requestRow.id,
          transitionCode: { in: ['ST-16', 'ST-17', 'ST-19'] },
        },
      }),
    ).toSatisfy((rows: Array<{ actorId: string | null }>) =>
      rows.every((row) => row.actorId === null),
    );
    const notifications = await prisma.notification.findMany({
      where: { quoteRequestId: requestRow.id, type: { in: ['NTF_06', 'NTF_07'] } },
      select: { recipientId: true, type: true },
    });
    expect(notifications).toHaveLength(3);
    expect(
      notifications
        .map(({ recipientId, type }) => ({ recipientId, type }))
        .sort((a, b) => a.recipientId.localeCompare(b.recipientId)),
    ).toEqual(
      [
        { recipientId: bidById.get(bidIds[0]!)!.artisanId, type: 'NTF_06' },
        { recipientId: bidById.get(bidIds[1]!)!.artisanId, type: 'NTF_06' },
        { recipientId: bidById.get(bidIds[2]!)!.artisanId, type: 'NTF_07' },
      ].sort((a, b) => a.recipientId.localeCompare(b.recipientId)),
    );
    const winnerDetails = await Promise.all(
      bidIds.slice(0, 2).map((bidId) => {
        const artisanId = bidById.get(bidId)!.artisanId;
        return request(app)
          .get(`/api/v1/bids/${bidId}`)
          .set(
            'Authorization',
            `Bearer ${artisans.find((artisan) => artisan.id === artisanId)!.token}`,
          );
      }),
    );
    expect(winnerDetails[0]!.body.buyerContact.email).toContain('@example.test');
    const rejectedBid = bidById.get(bidIds[2]!)!;
    const rejectedDetail = await request(app)
      .get(`/api/v1/bids/${rejectedBid.id}`)
      .set(
        'Authorization',
        `Bearer ${artisans.find((artisan) => artisan.id === rejectedBid.artisanId)!.token}`,
      );
    expect(rejectedDetail.body).not.toHaveProperty('buyerContact');
  });

  it('rejects insufficient quantity and stale versions without partial writes', async ({
    skip,
  }) => {
    if (!dbUp) return skip('PostgreSQL is unavailable');
    const insufficient = await scenario([{ quantity: 300 }, { quantity: 200 }]);
    const tooLittle = await accept(insufficient.requestRow.id, buyerToken, [
      { bidId: insufficient.bidIds[0]!, seenVersion: 1 },
    ]);
    expect(tooLittle.status).toBe(409);
    expect(tooLittle.body.code).toBe('ERR-RFQ-10');
    expect(tooLittle.body.details.bids).toHaveLength(2);
    const selectedBidRow = tooLittle.body.details.bids.find(
      (bid: { id: string }) => bid.id === insufficient.bidIds[0],
    );
    expect(selectedBidRow).toMatchObject({
      artisan: { id: expect.any(String), name: expect.any(String), slug: expect.any(String) },
      currentVersion: 1,
      unitPrice: 10_000,
      quantity: 300,
      totalAmount: 3_000_000,
      note: 'Woven paper fan specification',
    });
    expect(
      await prisma.quoteRequest.findUniqueOrThrow({ where: { id: insufficient.requestRow.id } }),
    ).toMatchObject({ status: 'BIDDING', allotmentCount: 0 });
    expect(
      await prisma.bid.count({
        where: { quoteRequestId: insufficient.requestRow.id, status: 'SUBMITTED' },
      }),
    ).toBe(2);

    const stale = await scenario([{ quantity: 500 }]);
    const staleBid = await prisma.bid.findUniqueOrThrow({ where: { id: stale.bidIds[0]! } });
    await prisma.bidVersion.create({
      data: {
        bidId: staleBid.id,
        versionNo: 2,
        unitPrice: 12_000,
        quantity: 500,
        completionDate: new Date(`${addDays(vnDate(), 8)}T00:00:00.000Z`),
      },
    });
    await prisma.bid.update({ where: { id: staleBid.id }, data: { currentVersion: 2 } });
    const staleResult = await accept(stale.requestRow.id, buyerToken, [
      { bidId: staleBid.id, seenVersion: 1 },
    ]);
    expect(staleResult.status).toBe(409);
    expect(staleResult.body.code).toBe('ERR-RFQ-11');
    expect(await prisma.bid.findUniqueOrThrow({ where: { id: staleBid.id } })).toMatchObject({
      status: 'SUBMITTED',
      acceptedVersion: null,
      currentVersion: 2,
    });
    expect(await prisma.allotment.count({ where: { quoteRequestId: stale.requestRow.id } })).toBe(
      0,
    );
  });

  it('rejects a selected Withdrawn bid and serializes acceptance against a concurrent revision', async ({
    skip,
  }) => {
    if (!dbUp) return skip('PostgreSQL is unavailable');
    const withdrawn = await scenario([{ status: 'WITHDRAWN', quantity: 500 }]);
    const withdrawnResult = await accept(withdrawn.requestRow.id, buyerToken, [
      { bidId: withdrawn.bidIds[0]!, seenVersion: 1 },
    ]);
    expect(withdrawnResult.status).toBe(409);
    expect(withdrawnResult.body.code).toBe('ERR-RFQ-12');
    expect(
      await prisma.quoteRequest.findUniqueOrThrow({ where: { id: withdrawn.requestRow.id } }),
    ).toMatchObject({ status: 'BIDDING', allotmentCount: 0 });

    const invalidPriority = await scenario([
      { quantity: 300 },
      { status: 'WITHDRAWN', quantity: 200 },
    ]);
    const staleBid = await prisma.bid.findUniqueOrThrow({
      where: { id: invalidPriority.bidIds[0]! },
    });
    await prisma.bidVersion.create({
      data: {
        bidId: staleBid.id,
        versionNo: 2,
        unitPrice: 12_000,
        quantity: 300,
        completionDate: new Date(`${addDays(vnDate(), 10)}T00:00:00.000Z`),
      },
    });
    await prisma.bid.update({ where: { id: staleBid.id }, data: { currentVersion: 2 } });
    const invalidPriorityResult = await accept(invalidPriority.requestRow.id, buyerToken, [
      { bidId: staleBid.id, seenVersion: 1 },
      { bidId: invalidPriority.bidIds[1]!, seenVersion: 1 },
    ]);
    expect(invalidPriorityResult.status).toBe(409);
    expect(invalidPriorityResult.body.code).toBe('ERR-RFQ-12');
    expect(
      await prisma.quoteRequest.findUniqueOrThrow({ where: { id: invalidPriority.requestRow.id } }),
    ).toMatchObject({ status: 'BIDDING', allotmentCount: 0 });

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const race = await scenario([{ quantity: 500 }]);
      const bidId = race.bidIds[0]!;
      let signalLocked!: () => void;
      let releaseLock!: () => void;
      const locked = new Promise<void>((resolve) => {
        signalLocked = resolve;
      });
      const gate = new Promise<void>((resolve) => {
        releaseLock = resolve;
      });
      const hold = withRequestLock(race.requestRow.id, async () => {
        signalLocked();
        await gate;
      });
      await locked;
      const acceptance = accept(race.requestRow.id, buyerToken, [{ bidId, seenVersion: 1 }]);
      const revision = request(app)
        .post(`/api/v1/bids/${bidId}/versions`)
        .set('Authorization', `Bearer ${artisans[0]!.token}`)
        .send({
          baseVersion: 1,
          unitPrice: 12_500,
          quantity: 500,
          completionDate: addDays(vnDate(), 9),
        });
      await new Promise((resolve) => setTimeout(resolve, 100));
      releaseLock();
      const [accepted, revised, held] = await Promise.all([acceptance, revision, hold]);
      expect(held.found).toBe(true);
      expect(Number(accepted.status === 200) + Number(revised.status === 201)).toBe(1);
      if (accepted.status === 200) {
        expect(revised.status).toBe(409);
        expect(revised.body.code).toBe('ERR-BID-07');
        expect(await prisma.bid.findUniqueOrThrow({ where: { id: bidId } })).toMatchObject({
          status: 'ACCEPTED',
          acceptedVersion: 1,
          currentVersion: 1,
        });
      } else {
        expect(accepted.status).toBe(409);
        expect(accepted.body.code).toBe('ERR-RFQ-11');
        expect(await prisma.bid.findUniqueOrThrow({ where: { id: bidId } })).toMatchObject({
          status: 'SUBMITTED',
          acceptedVersion: null,
          currentVersion: 2,
        });
      }
    }
  });

  it('enforces owner-only buyer access and serializes duplicate acceptance', async ({ skip }) => {
    if (!dbUp) return skip('PostgreSQL is unavailable');
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const { requestRow, bidIds } = await scenario([{ quantity: 500 }]);
      const bidId = bidIds[0]!;
      expect(
        (await accept(requestRow.id, otherBuyerToken, [{ bidId, seenVersion: 1 }])).body.code,
      ).toBe('ERR-RFQ-15');
      expect((await accept(requestRow.id, adminToken, [{ bidId, seenVersion: 1 }])).status).toBe(
        403,
      );
      const pair = await Promise.all([
        accept(requestRow.id, buyerToken, [{ bidId, seenVersion: 1 }]),
        accept(requestRow.id, buyerToken, [{ bidId, seenVersion: 1 }]),
      ]);
      expect(pair.map(({ status }) => status).sort()).toEqual([200, 409]);
      expect(pair.find(({ status }) => status === 409)?.body.code).toBe('ERR-RFQ-07');
      expect(await prisma.allotment.count({ where: { quoteRequestId: requestRow.id } })).toBe(1);
      expect(
        await prisma.notification.count({
          where: { quoteRequestId: requestRow.id, type: 'NTF_06' },
        }),
      ).toBe(1);
    }
  });

  it('serializes acceptance against withdrawal in 20 PostgreSQL races (SRS 5.6 pair 2)', async ({
    skip,
  }) => {
    if (!dbUp) return skip('PostgreSQL is unavailable');
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const { requestRow, bidIds } = await scenario([{ quantity: 500 }]);
      const bidId = bidIds[0]!;
      const [accepted, withdrawn] = await Promise.all([
        accept(requestRow.id, buyerToken, [{ bidId, seenVersion: 1 }]),
        request(app)
          .post(`/api/v1/bids/${bidId}/withdraw`)
          .set('Authorization', `Bearer ${artisans[0]!.token}`),
      ]);
      expect(Number(accepted.status === 200) + Number(withdrawn.status === 200)).toBe(1);
      const stored = await prisma.bid.findUniqueOrThrow({
        where: { id: bidId },
        include: { allotment: true },
      });
      const outcomes = await prisma.statusHistory.findMany({
        where: { entityType: 'BID', entityId: bidId, transitionCode: { in: ['ST-14', 'ST-16'] } },
      });
      expect(outcomes).toHaveLength(1);
      if (accepted.status === 200) {
        expect(withdrawn.body.code).toBe('ERR-BID-07');
        expect(stored).toMatchObject({
          status: 'ACCEPTED',
          acceptedVersion: 1,
          currentVersion: 1,
          allotment: { status: 'AWARDED', bidVersionNo: 1 },
        });
        expect(outcomes[0]!.transitionCode).toBe('ST-16');
      } else {
        expect(accepted.body.code).toBe('ERR-RFQ-12');
        expect(stored).toMatchObject({
          status: 'WITHDRAWN',
          acceptedVersion: null,
          allotment: null,
        });
        expect(outcomes[0]!.transitionCode).toBe('ST-14');
      }
      expect(await prisma.allotment.count({ where: { quoteRequestId: requestRow.id } })).toBe(
        Number(accepted.status === 200),
      );
    }
  }, 60_000);

  it('serializes acceptance against resubmission in 20 PostgreSQL races (SRS 5.6 pair 3)', async ({
    skip,
  }) => {
    if (!dbUp) return skip('PostgreSQL is unavailable');
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const { requestRow, bidIds } = await scenario([
        { status: 'WITHDRAWN', quantity: 500 },
        { quantity: 500 },
      ]);
      const withdrawnId = bidIds[0]!;
      const selectedId = bidIds[1]!;
      const [accepted, resubmitted] = await Promise.all([
        accept(requestRow.id, buyerToken, [{ bidId: selectedId, seenVersion: 1 }]),
        request(app)
          .post(`/api/v1/bids/${withdrawnId}/resubmit`)
          .set('Authorization', `Bearer ${artisans[0]!.token}`)
          .send({ unitPrice: 10_000, quantity: 500, completionDate: addDays(vnDate(), 9) }),
      ]);
      expect(accepted.status).toBe(200);
      const selected = await prisma.bid.findUniqueOrThrow({
        where: { id: selectedId },
        include: { allotment: true },
      });
      const resubmittedBid = await prisma.bid.findUniqueOrThrow({ where: { id: withdrawnId } });
      expect(selected).toMatchObject({
        status: 'ACCEPTED',
        acceptedVersion: 1,
        allotment: { status: 'AWARDED', bidVersionNo: 1 },
      });
      expect(resubmitted.status === 200 || resubmitted.body.code === 'ERR-BID-07').toBe(true);
      expect(resubmittedBid.status).toBe(resubmitted.status === 200 ? 'REJECTED' : 'WITHDRAWN');
      expect(await prisma.bidVersion.count({ where: { bidId: withdrawnId } })).toBe(
        resubmitted.status === 200 ? 2 : 1,
      );
      expect(await prisma.allotment.count({ where: { quoteRequestId: requestRow.id } })).toBe(1);
      expect(
        await prisma.statusHistory.count({
          where: { quoteRequestId: requestRow.id, transitionCode: 'ST-09' },
        }),
      ).toBe(1);
    }
  }, 60_000);

  it('serializes acceptance against cancellation in 20 PostgreSQL races (SRS 5.6 pair 4)', async ({
    skip,
  }) => {
    if (!dbUp) return skip('PostgreSQL is unavailable');
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const { requestRow, bidIds } = await scenario([{ quantity: 500 }]);
      const bidId = bidIds[0]!;
      const [accepted, cancelled] = await Promise.all([
        accept(requestRow.id, buyerToken, [{ bidId, seenVersion: 1 }]),
        request(app)
          .post(`/api/v1/quote-requests/${requestRow.id}/cancel`)
          .set('Authorization', `Bearer ${buyerToken}`)
          .send({ reason: 'No longer needed' }),
      ]);
      expect(Number(accepted.status === 200) + Number(cancelled.status === 200)).toBe(1);
      const storedRequest = await prisma.quoteRequest.findUniqueOrThrow({
        where: { id: requestRow.id },
      });
      const storedBid = await prisma.bid.findUniqueOrThrow({
        where: { id: bidId },
        include: { allotment: true },
      });
      expect(
        await prisma.statusHistory.count({
          where: { quoteRequestId: requestRow.id, transitionCode: 'ST-09' },
        }),
      ).toBe(Number(accepted.status === 200));
      if (accepted.status === 200) {
        expect(cancelled.body.code).toBe('ERR-RFQ-07');
        expect(storedRequest.status).toBe('ACCEPTED');
        expect(storedBid).toMatchObject({ status: 'ACCEPTED', allotment: { status: 'AWARDED' } });
      } else {
        expect(cancelled.status).toBe(200);
        expect(accepted.body.code).toBe('ERR-RFQ-09');
        expect(storedRequest.status).toBe('CANCELLED');
        expect(storedBid).toMatchObject({ status: 'VOID', allotment: null });
      }
      expect(await prisma.allotment.count({ where: { quoteRequestId: requestRow.id } })).toBe(
        Number(accepted.status === 200),
      );
    }
  }, 60_000);

  it('serializes acceptance against expiry in 20 PostgreSQL races (SRS 5.6 pair 5)', async ({
    skip,
  }) => {
    if (!dbUp) return skip('PostgreSQL is unavailable');
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const { requestRow, bidIds } = await scenario([{ quantity: 500 }]);
      const bidId = bidIds[0]!;
      const closesAt = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
      await prisma.quoteRequest.update({
        where: { id: requestRow.id },
        data: { bidDeadline: closesAt, bidClosesAt: closesAt },
      });
      const [accepted, expiry] = await Promise.all([
        accept(requestRow.id, buyerToken, [{ bidId, seenVersion: 1 }]),
        withRequestLock(
          requestRow.id,
          async (tx) =>
            (await tx.quoteRequest.findUniqueOrThrow({ where: { id: requestRow.id } })).status ===
            'EXPIRED',
          { continueAfterExpiry: true },
        ),
      ]);
      if (!expiry.found) throw new Error('Expiry lock did not find the quote request');
      const storedRequest = await prisma.quoteRequest.findUniqueOrThrow({
        where: { id: requestRow.id },
      });
      const storedBid = await prisma.bid.findUniqueOrThrow({
        where: { id: bidId },
        include: { allotment: true },
      });
      if (accepted.status === 200) {
        expect(expiry.value).toBe(false);
        expect(storedRequest.status).toBe('ACCEPTED');
        expect(storedBid).toMatchObject({ status: 'ACCEPTED', allotment: { status: 'AWARDED' } });
      } else {
        expect(accepted.body.code).toBe('ERR-RFQ-08');
        expect(expiry.value).toBe(true);
        expect(storedRequest.status).toBe('EXPIRED');
        expect(storedBid).toMatchObject({ status: 'VOID', allotment: null });
      }
      expect(
        await prisma.statusHistory.count({
          where: { quoteRequestId: requestRow.id, transitionCode: { in: ['ST-08', 'ST-09'] } },
        }),
      ).toBe(1);
      expect(await prisma.allotment.count({ where: { quoteRequestId: requestRow.id } })).toBe(
        Number(accepted.status === 200),
      );
    }
  }, 60_000);
});
