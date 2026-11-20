import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { race } from '../../../test/race';
import { prisma } from './prisma';
import { lockRow, withRequestLock, withTx } from './tx';

let dbUp = false;
let buyerId: string;
let requestId: string;
let otherRequestId: string;

async function createRequest(title: string) {
  return prisma.quoteRequest.create({ data: { buyerId, title } });
}

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  if (!dbUp) return;
  const buyer = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      passwordHash: 'unused',
      role: 'BUYER',
      displayName: 'RFQ lock test',
    },
  });
  buyerId = buyer.id;
  requestId = (await createRequest('RFQ lock test A')).id;
  otherRequestId = (await createRequest('RFQ lock test B')).id;
});

afterAll(async () => {
  try {
    if (dbUp && buyerId) {
      await prisma.quoteRequest.deleteMany({ where: { buyerId } });
      await prisma.user.delete({ where: { id: buyerId } });
    }
  } finally {
    await prisma.$disconnect();
  }
});

beforeEach(({ skip }) => {
  if (!dbUp) skip('PostgreSQL is unavailable');
});

describe('transaction and request locks', () => {
  it('rolls back a failed transaction and releases its lock', async () => {
    const before = await prisma.quoteRequest.findUniqueOrThrow({ where: { id: otherRequestId } });
    await expect(
      withRequestLock(otherRequestId, async (tx) => {
        await tx.quoteRequest.update({
          where: { id: otherRequestId },
          data: { version: { increment: 1 } },
        });
        throw new Error('abort');
      }),
    ).rejects.toThrow('abort');
    const after = await prisma.quoteRequest.findUniqueOrThrow({ where: { id: otherRequestId } });
    expect(after.version).toBe(before.version);
    await expect(withRequestLock(otherRequestId, async () => 'available')).resolves.toEqual({
      found: true,
      value: 'available',
    });
  });

  it('does not block a separate request', async () => {
    let release!: () => void;
    let entered!: () => void;
    const hold = new Promise<void>((resolve) => {
      release = resolve;
    });
    const locked = new Promise<void>((resolve) => {
      entered = resolve;
    });
    const holder = withRequestLock(requestId, async () => {
      entered();
      await hold;
    });
    await locked;
    try {
      await expect(withRequestLock(otherRequestId, async () => 'independent')).resolves.toEqual({
        found: true,
        value: 'independent',
      });
    } finally {
      release();
      await holder;
    }
  });

  it('serializes two operations on one request in all 20 races', async () => {
    await prisma.quoteRequest.update({ where: { id: requestId }, data: { version: 1 } });

    async function incrementVersion() {
      const result = await withRequestLock(requestId, async (tx) => {
        const current = await tx.quoteRequest.findUniqueOrThrow({ where: { id: requestId } });
        await delay(5);
        await tx.quoteRequest.update({
          where: { id: requestId },
          data: { version: { increment: 1 } },
        });
        return current.version;
      });
      if (!result.found) throw new Error('test request disappeared');
      return result.value;
    }

    const results = await race(20, incrementVersion, incrementVersion);
    for (const [iteration, observed] of results.entries()) {
      expect([...observed].sort((a, b) => a - b)).toEqual([1 + iteration * 2, 2 + iteration * 2]);
    }
    await expect(
      prisma.quoteRequest.findUniqueOrThrow({ where: { id: requestId } }),
    ).resolves.toMatchObject({ version: 41 });
  });

  it('retries one deadlock victim and lets both transactions finish', async () => {
    let waiting = 0;
    let openBarrier!: () => void;
    const barrier = new Promise<void>((resolve) => {
      openBarrier = resolve;
    });
    const attempts: [number, number] = [0, 0];

    async function takeLocks(operation: 0 | 1, first: string, second: string) {
      return withTx(async (tx) => {
        attempts[operation]++;
        expect(await lockRow(tx, 'QuoteRequest', first)).toBe(true);
        if (attempts[operation] === 1) {
          waiting++;
          if (waiting === 2) openBarrier();
          await barrier;
        }
        expect(await lockRow(tx, 'QuoteRequest', second)).toBe(true);
      });
    }

    await Promise.all([
      takeLocks(0, requestId, otherRequestId),
      takeLocks(1, otherRequestId, requestId),
    ]);
    expect(attempts[0] + attempts[1]).toBe(3);
    expect(attempts).toContain(2);
  });

  it('returns immediately for skipLocked and maps lock timeouts by caller', async () => {
    let signalLocked!: () => void;
    let releaseLock!: () => void;
    const locked = new Promise<void>((resolve) => {
      signalLocked = resolve;
    });
    const released = new Promise<void>((resolve) => {
      releaseLock = resolve;
    });
    const holder = withTx(async (tx) => {
      expect(await lockRow(tx, 'QuoteRequest', requestId)).toBe(true);
      signalLocked();
      await released;
    });
    await locked;

    try {
      await expect(
        withRequestLock(requestId, async () => 'must not run', { skipLocked: true }),
      ).resolves.toEqual({ found: false });

      await expect(withRequestLock(requestId, async () => 'must not run')).rejects.toMatchObject({
        code: 'ERR-RFQ-13',
      });
      await expect(
        withRequestLock(requestId, async () => 'must not run', {
          conflictCode: 'ERR-BID-15',
        }),
      ).rejects.toMatchObject({ code: 'ERR-BID-15' });
    } finally {
      releaseLock();
      await holder;
    }
  });
});
