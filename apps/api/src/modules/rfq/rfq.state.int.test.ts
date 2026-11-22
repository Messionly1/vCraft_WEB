import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../shared/db/prisma';
import { withRequestLock, withTx } from '../../shared/db/tx';
import { bidClosesAt } from '../../shared/time/vn';
import { bidErrors } from '../bid';
import { applyExpiryIfDue } from './rfq.expiry';
import { rfqErrors } from './rfq.errors';
import { transition } from './rfq.state';

let dbUp = false;
let buyerId: string;
let artisanId: string;
const requestIds: string[] = [];

async function createRequest(status: 'DRAFT' | 'SENT' | 'BIDDING', closes?: Date) {
  const request = await prisma.quoteRequest.create({
    data: { buyerId, title: `State test ${randomUUID()}`, status, bidClosesAt: closes },
  });
  requestIds.push(request.id);
  return request;
}

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  if (!dbUp) return;
  buyerId = (
    await prisma.user.create({
      data: {
        email: `${randomUUID()}@example.test`,
        passwordHash: 'unused',
        role: 'BUYER',
        displayName: 'State test',
      },
    })
  ).id;
  artisanId = (
    await prisma.user.create({
      data: {
        email: `${randomUUID()}@example.test`,
        passwordHash: 'unused',
        role: 'ARTISAN',
        displayName: 'State test artisan',
      },
    })
  ).id;
});

afterAll(async () => {
  try {
    if (dbUp && buyerId) {
      await prisma.notification.deleteMany({ where: { recipientId: buyerId } });
      await prisma.notification.deleteMany({ where: { recipientId: artisanId } });
      await prisma.bid.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.quoteRequest.deleteMany({ where: { id: { in: requestIds } } });
      await prisma.user.delete({ where: { id: buyerId } });
      await prisma.user.delete({ where: { id: artisanId } });
    }
  } finally {
    await prisma.$disconnect();
  }
});

beforeEach(({ skip }) => {
  if (!dbUp) skip('PostgreSQL is unavailable');
});

describe('RFQ state machine and access expiry', () => {
  it('records each valid transition once and rejects repeats / failed guards', async () => {
    const request = await createRequest('DRAFT');
    const base = {
      entityType: 'QUOTE_REQUEST' as const,
      entityId: request.id,
      quoteRequestId: request.id,
    };
    await withTx((tx) => transition(tx, { ...base, code: 'ST-01', actorId: buyerId }));
    await expect(withTx((tx) => transition(tx, { ...base, code: 'ST-01' }))).rejects.toMatchObject({
      code: 'ERR-RFQ-06',
    });
    await expect(
      withTx((tx) =>
        transition(tx, {
          ...base,
          code: 'ST-02',
          guard: () => {
            throw rfqErrors.create('ERR-RFQ-01');
          },
        }),
      ),
    ).rejects.toMatchObject({ code: 'ERR-RFQ-01' });
    await withRequestLock(request.id, (tx) =>
      transition(tx, { ...base, code: 'ST-02', guard: () => undefined }),
    );
    expect(
      await prisma.quoteRequest.findUniqueOrThrow({ where: { id: request.id } }),
    ).toMatchObject({ status: 'SENT', version: request.version + 1 });
    expect(
      await prisma.statusHistory.findMany({
        where: { quoteRequestId: request.id },
        orderBy: { createdAt: 'asc' },
      }),
    ).toMatchObject([
      { fromStatus: null, toStatus: 'DRAFT', transitionCode: 'ST-01' },
      { fromStatus: 'DRAFT', toStatus: 'SENT', transitionCode: 'ST-02' },
    ]);
  });

  it('runs operation guards before source-state errors and maps missing entities to 404 codes', async () => {
    const request = await createRequest('DRAFT');
    await prisma.quoteRequest.update({
      where: { id: request.id },
      data: { status: 'ACCEPTED' },
    });
    await expect(
      withTx((tx) =>
        transition(tx, {
          code: 'ST-02',
          entityType: 'QUOTE_REQUEST',
          entityId: request.id,
          quoteRequestId: request.id,
          guard: () => {
            throw rfqErrors.create('ERR-RFQ-07');
          },
        }),
      ),
    ).rejects.toMatchObject({ code: 'ERR-RFQ-07' });

    await expect(
      withTx((tx) =>
        transition(tx, {
          code: 'ST-02',
          entityType: 'QUOTE_REQUEST',
          entityId: randomUUID(),
          quoteRequestId: randomUUID(),
        }),
      ),
    ).rejects.toMatchObject({ code: 'ERR-RFQ-15', status: 404 });
    await expect(
      withTx((tx) =>
        transition(tx, {
          code: 'ST-14',
          entityType: 'BID',
          entityId: randomUUID(),
          quoteRequestId: request.id,
        }),
      ),
    ).rejects.toMatchObject({ code: 'ERR-BID-10', status: 404 });

    expect(await prisma.statusHistory.count({ where: { quoteRequestId: request.id } })).toBe(0);
  });

  it('rolls back state when history insert fails and preserves append-only history', async () => {
    const request = await createRequest('DRAFT');
    await expect(
      withTx((tx) =>
        transition(tx, {
          code: 'ST-02',
          entityType: 'QUOTE_REQUEST',
          entityId: request.id,
          quoteRequestId: request.id,
          actorId: randomUUID(),
        }),
      ),
    ).rejects.toThrow();
    expect(
      await prisma.quoteRequest.findUniqueOrThrow({ where: { id: request.id } }),
    ).toMatchObject({ status: 'DRAFT' });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: request.id } })).toBe(0);
  });

  it('expires at exactly 00:00 Vietnam time and commits before returning the user error', async () => {
    const closes = bidClosesAt('2026-11-30');
    const request = await createRequest('SENT', closes);
    await withTx(async (tx) => {
      expect(await applyExpiryIfDue(tx, request, new Date(closes.getTime() - 1))).toBe(false);
      expect(await applyExpiryIfDue(tx, request, closes)).toBe(true);
    });
    expect(
      await prisma.quoteRequest.findUniqueOrThrow({ where: { id: request.id } }),
    ).toMatchObject({
      status: 'EXPIRED',
      expiredAt: closes,
      version: request.version + 1,
    });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: request.id } })).toBe(1);
    expect(
      await prisma.notification.count({ where: { quoteRequestId: request.id, type: 'NTF_10' } }),
    ).toBe(1);

    const old = await createRequest('SENT', new Date(Date.now() - 1000));
    await expect(withRequestLock(old.id, async () => 'should not run')).rejects.toMatchObject({
      code: 'ERR-RFQ-08',
    });
    expect(await prisma.quoteRequest.findUniqueOrThrow({ where: { id: old.id } })).toMatchObject({
      status: 'EXPIRED',
    });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: old.id } })).toBe(1);
    await expect(
      withRequestLock(old.id, async () => {
        throw rfqErrors.create('ERR-RFQ-25');
      }),
    ).rejects.toMatchObject({ code: 'ERR-RFQ-25' });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: old.id } })).toBe(1);
    await expect(
      withRequestLock(
        old.id,
        async () => {
          throw bidErrors.create('ERR-BID-11');
        },
        { expiryErrorCode: 'ERR-BID-08' },
      ),
    ).rejects.toMatchObject({ code: 'ERR-BID-11' });

    const jobCandidate = await createRequest('SENT', new Date(Date.now() - 1000));
    await expect(
      withRequestLock(
        jobCandidate.id,
        async (tx) =>
          (await tx.quoteRequest.findUniqueOrThrow({ where: { id: jobCandidate.id } })).status,
        { skipLocked: true, continueAfterExpiry: true },
      ),
    ).resolves.toEqual({ found: true, value: 'EXPIRED' });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: jobCandidate.id } })).toBe(
      1,
    );
  });

  it('uses seven full days after close for Bidding with a submitted bid', async () => {
    const closes = bidClosesAt('2026-11-30');
    const request = await createRequest('BIDDING', closes);
    const bid = await prisma.bid.create({
      data: { quoteRequestId: request.id, artisanId },
    });
    await withTx(async (tx) => {
      expect(
        await applyExpiryIfDue(tx, request, new Date(closes.getTime() + 7 * 86400000 - 1)),
      ).toBe(false);
      expect(await applyExpiryIfDue(tx, request, new Date(closes.getTime() + 7 * 86400000))).toBe(
        true,
      );
    });
    expect(await prisma.bid.findUniqueOrThrow({ where: { id: bid.id } })).toMatchObject({
      status: 'VOID',
    });
    expect(
      await prisma.statusHistory.findMany({ where: { quoteRequestId: request.id } }),
    ).toHaveLength(2);
    expect(await prisma.notification.count({ where: { quoteRequestId: request.id } })).toBe(2);
    expect(
      await prisma.quoteRequest.findUniqueOrThrow({ where: { id: request.id } }),
    ).toMatchObject({
      expiredAt: new Date(closes.getTime() + 7 * 86400000),
      version: request.version + 1,
    });
    await prisma.bid.delete({ where: { id: bid.id } });
  });

  it('rolls back the complete expiry unit when its enclosing operation fails', async () => {
    const closes = new Date(Date.now() - 1000);
    const request = await createRequest('SENT', closes);
    await expect(
      withTx(async (tx) => {
        expect(await applyExpiryIfDue(tx, request, new Date())).toBe(true);
        throw new Error('force operation rollback');
      }),
    ).rejects.toThrow('force operation rollback');

    expect(
      await prisma.quoteRequest.findUniqueOrThrow({ where: { id: request.id } }),
    ).toMatchObject({ status: 'SENT', expiredAt: null });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: request.id } })).toBe(0);
    expect(await prisma.notification.count({ where: { quoteRequestId: request.id } })).toBe(0);
  });

  it('expires only once under concurrent access', async () => {
    const request = await createRequest('SENT', new Date(Date.now() - 1000));
    const results = await Promise.allSettled([
      withRequestLock(request.id, async () => {
        throw rfqErrors.create('ERR-RFQ-25');
      }),
      withRequestLock(request.id, async () => {
        throw rfqErrors.create('ERR-RFQ-25');
      }),
    ]);
    const codes = results
      .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
      .map(({ reason }) => reason.code)
      .sort();
    expect(codes).toEqual(['ERR-RFQ-08', 'ERR-RFQ-25']);
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: request.id } })).toBe(1);
    expect(await prisma.notification.count({ where: { quoteRequestId: request.id } })).toBe(1);
  });

  it('blocks editing history but permits deleting a Draft with its ST-01 history', async () => {
    const request = await createRequest('DRAFT');
    await withTx((tx) =>
      transition(tx, {
        code: 'ST-01',
        entityType: 'QUOTE_REQUEST',
        entityId: request.id,
        quoteRequestId: request.id,
        actorId: buyerId,
      }),
    );
    const history = await prisma.statusHistory.findFirstOrThrow({
      where: { quoteRequestId: request.id },
    });
    await expect(prisma.statusHistory.delete({ where: { id: history.id } })).rejects.toThrow();
    await prisma.quoteRequest.delete({ where: { id: request.id } });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: request.id } })).toBe(0);
  });
});
