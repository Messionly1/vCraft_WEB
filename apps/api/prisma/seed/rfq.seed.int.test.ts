import { beforeAll, expect, it } from 'vitest';
import { reviseBid } from '../../src/modules/bid';
import { acceptBids } from '../../src/modules/rfq';
import { prisma } from '../../src/shared/db/prisma';
import { connectRedis, redis } from '../../src/shared/redis/client';
import { describeDb } from '../../test/db';
import { fixtureId } from './seed.data';
import { runSeed } from './index';
import { rfqSeedPlan } from './rfq.seed';

describeDb('TASK-RFQ-12 demo seed repeatability', () => {
  beforeAll(async () => {
    await connectRedis();
    expect(await redis.ping()).toBe('PONG');
    await runSeed(prisma);
  }, 180_000);

  it('keeps business changes and status history when reseeding after K3 revision and acceptance', async () => {
    const requestId = fixtureId('rfq:request:k3-5000');
    const buyerId = rfqSeedPlan.buyerId;
    const fixtureRequestIds = rfqSeedPlan.requests.map(({ key }) =>
      fixtureId(`rfq:request:${key}`),
    );
    const fixtureScope = { quoteRequestId: { in: fixtureRequestIds } };
    const bids = await prisma.bid.findMany({
      where: { quoteRequestId: requestId, status: 'SUBMITTED' },
      include: { versions: true },
    });
    const k3Assignments = Object.fromEntries(
      bids.map(({ artisanId, currentVersion, versions }) => [
        versions.find(({ versionNo }) => versionNo === currentVersion)!.quantity,
        artisanId,
      ]),
    );
    expect(k3Assignments).toEqual({
      3_000: rfqSeedPlan.k3.artisanIds[0],
      2_000: rfqSeedPlan.k3.artisanIds[1],
      1_000: rfqSeedPlan.k3.artisanIds[2],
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
    expect(await prisma.bidVersion.count({ where: { bid: fixtureScope } })).toBe(
      rfqSeedPlan.versionCount + 1,
    );
    expect(await prisma.allotment.count({ where: fixtureScope })).toBe(rfqSeedPlan.allotmentCount);
    await expect(runSeed(prisma)).resolves.toBeUndefined();

    const updatedBids = await prisma.bid.findMany({
      where: { quoteRequestId: requestId, status: 'SUBMITTED' },
      include: { versions: true },
    });
    const choices = updatedBids.flatMap((bid) => {
      const current = bid.versions.find(({ versionNo }) => versionNo === bid.currentVersion);
      if (!current || (current.quantity !== 2_000 && current.quantity !== 3_000)) return [];
      return [
        {
          bidId: bid.id,
          seenVersion: bid.currentVersion,
          quantity: current.quantity,
        },
      ];
    });
    expect(choices.map(({ quantity }) => quantity).sort((a, b) => a - b)).toEqual([2_000, 3_000]);
    await acceptBids(buyerId, requestId, {
      selections: choices.map(({ bidId, seenVersion }) => ({ bidId, seenVersion })),
    });

    const historyCount = await prisma.statusHistory.count({ where: { quoteRequestId: requestId } });
    const versionCount = await prisma.bidVersion.count({
      where: { bid: { quoteRequestId: requestId } },
    });
    expect(versionCount).toBe(8);
    expect(await prisma.allotment.count({ where: { quoteRequestId: requestId } })).toBe(2);
    expect(await prisma.bid.count({ where: fixtureScope })).toBe(rfqSeedPlan.bidCount);
    expect(await prisma.bidVersion.count({ where: { bid: fixtureScope } })).toBe(
      rfqSeedPlan.versionCount + 1,
    );
    expect(await prisma.allotment.count({ where: fixtureScope })).toBe(
      rfqSeedPlan.allotmentCount + 2,
    );
    await expect(runSeed(prisma)).resolves.toBeUndefined();

    const request = await prisma.quoteRequest.findUniqueOrThrow({ where: { id: requestId } });
    expect(request).toMatchObject({ status: 'ACCEPTED', allotmentCount: 2 });
    expect(await prisma.allotment.count({ where: { quoteRequestId: requestId } })).toBe(2);
    expect(await prisma.bidVersion.count({ where: { bid: { quoteRequestId: requestId } } })).toBe(
      versionCount,
    );
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: requestId } })).toBe(
      historyCount,
    );
    expect(await prisma.bid.count({ where: fixtureScope })).toBe(rfqSeedPlan.bidCount);
    expect(await prisma.bidVersion.count({ where: { bid: fixtureScope } })).toBe(
      rfqSeedPlan.versionCount + 1,
    );
    expect(await prisma.allotment.count({ where: fixtureScope })).toBe(
      rfqSeedPlan.allotmentCount + 2,
    );
  }, 180_000);

  it('assigns the K7 Hòa An fixture two open bids and one existing allotment', async () => {
    const requestIds = rfqSeedPlan.k7.submittedRequestKeys.map((key) =>
      fixtureId(`rfq:request:${key}`),
    );
    const submittedBids = await prisma.bid.findMany({
      where: {
        artisanId: rfqSeedPlan.k7.artisanId,
        quoteRequestId: { in: requestIds },
        status: 'SUBMITTED',
      },
      include: {
        versions: true,
        quoteRequest: { select: { buyerId: true } },
      },
    });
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
  });

  it('uses the seeded buyer1 account and refuses to rewrite stale fixture ownership', async () => {
    const buyer = await prisma.user.findUniqueOrThrow({
      where: { id: rfqSeedPlan.buyerId },
    });
    expect(buyer).toMatchObject({ email: rfqSeedPlan.buyerEmail, role: 'BUYER' });

    const buyer2 = await prisma.user.findUniqueOrThrow({
      where: { email: 'buyer2@demo.vcraft.vn' },
    });
    const fixtureRequestIds = rfqSeedPlan.requests.map(({ key }) =>
      fixtureId(`rfq:request:${key}`),
    );
    const ownedRequests = await prisma.quoteRequest.findMany({
      where: { id: { in: fixtureRequestIds } },
      select: { buyerId: true },
    });
    expect(ownedRequests).toHaveLength(rfqSeedPlan.requests.length);
    expect(ownedRequests.every(({ buyerId }) => buyerId === buyer.id)).toBe(true);

    const requestId = fixtureId('rfq:request:k3-5000');
    await prisma.quoteRequest.update({ where: { id: requestId }, data: { buyerId: buyer2.id } });
    try {
      await expect(runSeed(prisma, ['rfq'])).rejects.toThrow(/stale Buyer ownership/);
      const unchanged = await prisma.quoteRequest.findUniqueOrThrow({ where: { id: requestId } });
      expect(unchanged.buyerId).toBe(buyer2.id);
    } finally {
      await prisma.quoteRequest.update({ where: { id: requestId }, data: { buyerId: buyer.id } });
    }
  });
});
