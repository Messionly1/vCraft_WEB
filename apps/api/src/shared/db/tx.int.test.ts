import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { race } from '../../../test/race';
import { prisma } from './prisma';
import {
  lockRow,
  withRequestAndUserLock,
  withRequestLock,
  withTx,
} from './tx';

let dbUp = false;
let buyerId: string;
let artisanId: string;
let requestId: string;
let otherRequestId: string;
let bidId: string;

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
  artisanId = (
    await prisma.user.create({
      data: {
        email: `${randomUUID()}@example.test`,
        passwordHash: 'unused',
        role: 'ARTISAN',
        displayName: 'RFQ lock artisan',
      },
    })
  ).id;
  bidId = (
    await prisma.bid.create({
      data: {
        quoteRequestId: requestId,
        artisanId,
        status: 'SUBMITTED',
        currentVersion: 1,
      },
    })
  ).id;
});

afterAll(async () => {
  try {
    if (dbUp && buyerId) {
      await prisma.bid.deleteMany({ where: { id: bidId } });
      await prisma.quoteRequest.deleteMany({ where: { buyerId } });
      await prisma.user.delete({ where: { id: buyerId } });
      if (artisanId) await prisma.user.delete({ where: { id: artisanId } });
    }
  } finally {
    await prisma.$disconnect();
  }
});

beforeEach(({ skip }) => {
  if (!dbUp) skip('PostgreSQL is unavailable');
});

describe('transaction and request locks', () => {
  it('serializes cancel with a lockUser-style User FOR UPDATE transaction', async () => {
    await prisma.bid.update({
      where: { id: bidId },
      data: { status: 'SUBMITTED' },
    });

    const cancel = withRequestAndUserLock(
      requestId,
      async (tx) =>
        [
          buyerId,
          ...(
            await tx.bid.findMany({
              where: {
                quoteRequestId: requestId,
                status: { in: ['SUBMITTED', 'WITHDRAWN'] },
              },
              select: { artisanId: true },
            })
          ).map((bid) => bid.artisanId),
        ],
      async (tx) => {
        await tx.bid.update({
          where: { id: bidId },
          data: { status: 'VOID' },
        });
        return 'cancelled';
      },
      { conflictCode: 'ERR-RFQ-13' },
    );

    const lockUser = withTx(async (tx) => {
      expect(await lockRow(tx, 'User', artisanId)).toBe(true);
      await delay(20);
      expect(await lockRow(tx, 'QuoteRequest', requestId)).toBe(true);
      await tx.bid.update({
        where: { id: bidId },
        data: { status: 'WITHDRAWN' },
      });
      return 'locked';
    });

    await expect(Promise.all([cancel, lockUser])).resolves.toEqual([
      expect.objectContaining({ found: true }),
      'locked',
    ]);
  });

  it('rolls back and rejects when recipient set keeps changing after the request lock', async () => {
    let calls = 0;
    let callbackCalls = 0;
    await expect(
      withRequestAndUserLock(
        requestId,
        async () => {
          const recipientSets = [
            [buyerId],
            [buyerId, '00000000-0000-4000-8000-000000000001'],
            [buyerId],
            [buyerId, '00000000-0000-4000-8000-000000000002'],
            [buyerId],
            [buyerId, '00000000-0000-4000-8000-000000000003'],
          ];
          return recipientSets[calls++] ?? [];
        },
        async () => {
          callbackCalls++;
          return 'must not commit';
        },
        { conflictCode: 'ERR-RFQ-13' },
      ),
    ).rejects.toMatchObject({
      code: 'ERR-RFQ-13',
      message: expect.stringContaining('Nháp'),
      details: { status: 'DRAFT' },
    });
    expect(calls).toBe(6);
    expect(callbackCalls).toBe(0);

    await expect(
      prisma.quoteRequest.findUniqueOrThrow({ where: { id: requestId } }),
    ).resolves.toMatchObject({ status: 'DRAFT' });
  });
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

  it('retries an ORM deadlock reported as Prisma P2034 or raw 40P01', async () => {
    const before = await prisma.quoteRequest.findMany({
      where: { id: { in: [requestId, otherRequestId] } },
      select: { id: true, version: true },
    });
    const versions = new Map(before.map(({ id, version }) => [id, version]));
    let waiting = 0;
    let openBarrier!: () => void;
    const barrier = new Promise<void>((resolve) => {
      openBarrier = resolve;
    });
    const attempts: [number, number] = [0, 0];

    async function updateInOppositeOrder(operation: 0 | 1, first: string, second: string) {
      return withTx(async (tx) => {
        attempts[operation]++;
        await tx.quoteRequest.update({
          where: { id: first },
          data: { version: { increment: 1 } },
        });
        if (attempts[operation] === 1) {
          waiting++;
          if (waiting === 2) openBarrier();
          await barrier;
        }
        await tx.quoteRequest.update({
          where: { id: second },
          data: { version: { increment: 1 } },
        });
      });
    }

    await Promise.all([
      updateInOppositeOrder(0, requestId, otherRequestId),
      updateInOppositeOrder(1, otherRequestId, requestId),
    ]);

    expect(attempts[0] + attempts[1]).toBe(3);
    expect(attempts).toContain(2);
    await expect(
      prisma.quoteRequest.findUniqueOrThrow({ where: { id: requestId } }),
    ).resolves.toMatchObject({ version: (versions.get(requestId) ?? 0) + 2 });
    await expect(
      prisma.quoteRequest.findUniqueOrThrow({ where: { id: otherRequestId } }),
    ).resolves.toMatchObject({ version: (versions.get(otherRequestId) ?? 0) + 2 });
  });

  it('does not infer SQLSTATE from an error message containing user input', async () => {
    const validationError = new Error('invalid title contains 40P01 and 55P03');
    let attempts = 0;

    await expect(
      withTx(async () => {
        attempts++;
        throw validationError;
      }),
    ).rejects.toBe(validationError);
    expect(attempts).toBe(1);
  });

  it('maps a direct withTx lock timeout to ERR-SYS-04', async () => {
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
        withTx(async (tx) => {
          await lockRow(tx, 'QuoteRequest', requestId);
        }),
      ).rejects.toMatchObject({ code: 'ERR-SYS-04' });
    } finally {
      releaseLock();
      await holder;
    }
  });

  it('returns immediately for skipLocked and maps RFQ lock timeouts', async () => {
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
        details: { status: 'DRAFT' },
      });
    } finally {
      releaseLock();
      await holder;
    }
  });

  it('maps BID lock timeouts with the current request status', async () => {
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
        withRequestLock(requestId, async () => 'must not run', {
          conflictCode: 'ERR-BID-15',
        }),
      ).rejects.toMatchObject({ code: 'ERR-BID-15', details: { status: 'DRAFT' } });
    } finally {
      releaseLock();
      await holder;
    }
  });
});
