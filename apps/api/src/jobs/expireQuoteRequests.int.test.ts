import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { createArtisan, createQuoteRequest, createUser, describeDb, resetDb } from '../../test';
import { prisma } from '../shared/db/prisma';
import { lockRow, withTx } from '../shared/db/tx';
import { connectRedis, redis } from '../shared/redis/client';
import * as rfq from '../modules/rfq';
import { expiryCandidateWhere } from '../modules/rfq';
import { expireQuoteRequests } from './expireQuoteRequests';

const DAY_MS = 24 * 60 * 60 * 1000;

describeDb('expireQuoteRequests', () => {
  beforeAll(connectRedis);
  beforeEach(resetDb);
  afterAll(async () => {
    await prisma.$disconnect();
    redis.disconnect();
  });

  it('expires due requests through ST-07 and ignores requests that are not due', async () => {
    const buyer = await createUser();
    const due = await createQuoteRequest({
      buyerId: buyer.id,
      status: 'SENT',
      bidClosesAt: new Date(Date.now() - 60_000),
    });
    const future = await createQuoteRequest({
      buyerId: buyer.id,
      status: 'SENT',
      bidClosesAt: new Date(Date.now() + DAY_MS),
    });

    await expireQuoteRequests();

    await expect(
      prisma.quoteRequest.findUniqueOrThrow({ where: { id: due.id } }),
    ).resolves.toMatchObject({
      status: 'EXPIRED',
      version: due.version + 1,
    });
    await expect(
      prisma.quoteRequest.findUniqueOrThrow({ where: { id: future.id } }),
    ).resolves.toMatchObject({ status: 'SENT', version: future.version });
    await expect(
      prisma.statusHistory.findMany({ where: { quoteRequestId: due.id } }),
    ).resolves.toMatchObject([
      {
        transitionCode: 'ST-07',
        fromStatus: 'SENT',
        toStatus: 'EXPIRED',
        actorId: null,
      },
    ]);
    await expect(
      prisma.notification.findMany({ where: { quoteRequestId: due.id } }),
    ).resolves.toMatchObject([
      {
        recipientId: buyer.id,
        type: 'NTF_10',
        summary: `Yêu cầu ${due.title} đã hết hạn`,
      },
    ]);
  });

  it('applies ST-08 atomically after seven days and remains idempotent', async () => {
    const buyer = await createUser();
    const artisan = await createArtisan();
    const request = await createQuoteRequest({
      buyerId: buyer.id,
      status: 'BIDDING',
      bidClosesAt: new Date(Date.now() - 7 * DAY_MS - 60_000),
      bidCount: 1,
    });
    const bid = await prisma.bid.create({
      data: { quoteRequestId: request.id, artisanId: artisan.id },
    });

    await expireQuoteRequests();
    await expireQuoteRequests();

    await expect(
      prisma.quoteRequest.findUniqueOrThrow({ where: { id: request.id } }),
    ).resolves.toMatchObject({ status: 'EXPIRED', version: request.version + 1 });
    await expect(prisma.bid.findUniqueOrThrow({ where: { id: bid.id } })).resolves.toMatchObject({
      status: 'VOID',
    });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: request.id } })).toBe(2);
    expect(
      await prisma.statusHistory.count({
        where: { quoteRequestId: request.id, transitionCode: 'ST-08' },
      }),
    ).toBe(1);
    expect(
      await prisma.statusHistory.count({
        where: { quoteRequestId: request.id, transitionCode: 'ST-18' },
      }),
    ).toBe(1);
    expect(
      await prisma.notification.count({ where: { quoteRequestId: request.id, type: 'NTF_10' } }),
    ).toBe(2);
    await expect(
      prisma.notification.findMany({
        where: { quoteRequestId: request.id, type: 'NTF_10' },
        orderBy: { recipientId: 'asc' },
        select: { recipientId: true },
      }),
    ).resolves.toEqual([buyer.id, artisan.id].sort().map((recipientId) => ({ recipientId })));
  });

  it('excludes a recent Bidding request with bids from expiry candidates', async () => {
    const buyer = await createUser();
    const artisan = await createArtisan();
    const request = await createQuoteRequest({
      buyerId: buyer.id,
      status: 'BIDDING',
      bidClosesAt: new Date(Date.now() - DAY_MS),
      bidCount: 1,
    });
    await prisma.bid.create({ data: { quoteRequestId: request.id, artisanId: artisan.id } });

    const candidates = await prisma.quoteRequest.findMany({
      where: expiryCandidateWhere(new Date()),
      select: { id: true },
    });
    expect(candidates.map(({ id }) => id)).not.toContain(request.id);

    await expireQuoteRequests();

    await expect(
      prisma.quoteRequest.findUniqueOrThrow({ where: { id: request.id } }),
    ).resolves.toMatchObject({ status: 'BIDDING', expiredAt: null, version: request.version });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: request.id } })).toBe(0);
    expect(await prisma.notification.count({ where: { quoteRequestId: request.id } })).toBe(0);
  });

  it('continues processing after one candidate fails', async () => {
    const buyer = await createUser();
    const failed = await createQuoteRequest({
      buyerId: buyer.id,
      status: 'SENT',
      bidClosesAt: new Date(Date.now() - 60_000),
    });
    const next = await createQuoteRequest({
      buyerId: buyer.id,
      status: 'SENT',
      bidClosesAt: new Date(Date.now() - 60_000),
    });
    const orderedIds = (
      await prisma.quoteRequest.findMany({
        where: expiryCandidateWhere(new Date()),
        orderBy: { id: 'asc' },
        select: { id: true },
      })
    ).map(({ id }) => id);
    expect(new Set(orderedIds)).toEqual(new Set([failed.id, next.id]));
    const logError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(rfq, 'expireIfDue').mockRejectedValueOnce(new Error('temporary row failure'));

    try {
      await expireQuoteRequests();
    } finally {
      vi.restoreAllMocks();
    }

    expect(logError).toHaveBeenCalledWith(
      '[job:expire-rfq]',
      orderedIds[0],
      expect.objectContaining({ message: 'temporary row failure' }),
    );
    const failedId = orderedIds[0];
    const processedId = orderedIds[1];
    await expect(
      prisma.quoteRequest.findUniqueOrThrow({ where: { id: failedId } }),
    ).resolves.toMatchObject({ status: 'SENT' });
    await expect(
      prisma.quoteRequest.findUniqueOrThrow({ where: { id: processedId } }),
    ).resolves.toMatchObject({ status: 'EXPIRED' });
  });

  it('invalidates Guest detail and list caches after expiry commits', async () => {
    const buyer = await createUser();
    const request = await createQuoteRequest({
      buyerId: buyer.id,
      status: 'SENT',
      bidClosesAt: new Date(Date.now() - 60_000),
    });
    const detailKey = `cache:rfq:guest:${request.id}`;
    const listKey = 'cache:rfq:guest:list:expiry-test';
    await redis.set(detailKey, 'stale-detail', 'EX', 30);
    await redis.set(listKey, 'stale-list', 'EX', 30);

    await expireQuoteRequests();

    await expect(redis.exists(detailKey)).resolves.toBe(0);
    await expect(redis.exists(listKey)).resolves.toBe(0);
  });

  it('skips a locked request without blocking and processes it on the next run', async () => {
    const buyer = await createUser();
    const lockedRequest = await createQuoteRequest({
      buyerId: buyer.id,
      status: 'SENT',
      bidClosesAt: new Date(Date.now() - 60_000),
    });
    const availableRequest = await createQuoteRequest({
      buyerId: buyer.id,
      status: 'SENT',
      bidClosesAt: new Date(Date.now() - 60_000),
    });
    let signalLocked!: () => void;
    let releaseLock!: () => void;
    const locked = new Promise<void>((resolve) => {
      signalLocked = resolve;
    });
    const released = new Promise<void>((resolve) => {
      releaseLock = resolve;
    });
    const holder = withTx(async (tx) => {
      try {
        expect(await lockRow(tx, 'QuoteRequest', lockedRequest.id)).toBe(true);
      } finally {
        signalLocked();
      }
      await released;
    });
    await locked;

    try {
      await expireQuoteRequests();
      await expect(
        prisma.quoteRequest.findUniqueOrThrow({ where: { id: lockedRequest.id } }),
      ).resolves.toMatchObject({ status: 'SENT' });
      await expect(
        prisma.quoteRequest.findUniqueOrThrow({ where: { id: availableRequest.id } }),
      ).resolves.toMatchObject({ status: 'EXPIRED' });
    } finally {
      releaseLock();
      await holder;
    }

    await expireQuoteRequests();
    await expect(
      prisma.quoteRequest.findUniqueOrThrow({ where: { id: lockedRequest.id } }),
    ).resolves.toMatchObject({ status: 'EXPIRED' });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: lockedRequest.id } })).toBe(
      1,
    );
    expect(await prisma.notification.count({ where: { quoteRequestId: lockedRequest.id } })).toBe(
      1,
    );
  });

  it('does not duplicate history or notifications when two job runs overlap', async () => {
    const buyer = await createUser();
    const request = await createQuoteRequest({
      buyerId: buyer.id,
      status: 'SENT',
      bidClosesAt: new Date(Date.now() - 60_000),
    });

    await Promise.all([expireQuoteRequests(), expireQuoteRequests()]);

    await expect(
      prisma.quoteRequest.findUniqueOrThrow({ where: { id: request.id } }),
    ).resolves.toMatchObject({ status: 'EXPIRED', version: request.version + 1 });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: request.id } })).toBe(1);
    expect(await prisma.notification.count({ where: { quoteRequestId: request.id } })).toBe(1);
  });
});
