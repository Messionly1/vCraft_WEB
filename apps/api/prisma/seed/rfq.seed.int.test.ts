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
    const buyerId = fixtureId('rfq:buyer:task-rfq-12');
    const fixtureRequestIds = rfqSeedPlan.requests.map(({ key }) =>
      fixtureId(`rfq:request:${key}`),
    );
    const fixtureScope = { quoteRequestId: { in: fixtureRequestIds } };
    const bids = await prisma.bid.findMany({
      where: { quoteRequestId: requestId, status: 'SUBMITTED' },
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
});
