import { randomUUID } from 'node:crypto';
import type { HistoryEntityType } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../shared/db/prisma';
import { withRequestLock, withTx } from '../../shared/db/tx';
import { AppError } from '../../shared/http/errors';
import {
  TRANSITION_RULES,
  transition,
  type TransitionCode,
  type TransitionGuard,
  type TransitionInput,
  type TransitionState,
} from './rfq.state';

type MatrixCase = {
  code: TransitionCode;
  entity: HistoryEntityType;
  from: TransitionState | null;
  to: TransitionState;
  invalid: TransitionState;
  errorCode: 'ERR-RFQ-06' | 'ERR-BID-09' | 'ERR-RFQ-17';
  bidVersionNo?: number;
};

/** One row per SRS transition. ST-06/ST-07 have an additional valid-source case below. */
const MATRIX = [
  {
    code: 'ST-01',
    entity: 'QUOTE_REQUEST',
    from: null,
    to: 'DRAFT',
    invalid: 'SENT',
    errorCode: 'ERR-RFQ-06',
  },
  {
    code: 'ST-02',
    entity: 'QUOTE_REQUEST',
    from: 'DRAFT',
    to: 'SENT',
    invalid: 'DELIVERED',
    errorCode: 'ERR-RFQ-06',
  },
  {
    code: 'ST-03',
    entity: 'QUOTE_REQUEST',
    from: 'SENT',
    to: 'BIDDING',
    invalid: 'DELIVERED',
    errorCode: 'ERR-RFQ-06',
  },
  {
    code: 'ST-04',
    entity: 'QUOTE_REQUEST',
    from: 'SENT',
    to: 'CANCELLED',
    invalid: 'DELIVERED',
    errorCode: 'ERR-RFQ-06',
  },
  {
    code: 'ST-05',
    entity: 'QUOTE_REQUEST',
    from: 'BIDDING',
    to: 'CANCELLED',
    invalid: 'DELIVERED',
    errorCode: 'ERR-RFQ-06',
  },
  {
    code: 'ST-06',
    entity: 'QUOTE_REQUEST',
    from: 'SENT',
    to: 'CANCELLED',
    invalid: 'DELIVERED',
    errorCode: 'ERR-RFQ-06',
  },
  {
    code: 'ST-07',
    entity: 'QUOTE_REQUEST',
    from: 'SENT',
    to: 'EXPIRED',
    invalid: 'DELIVERED',
    errorCode: 'ERR-RFQ-06',
  },
  {
    code: 'ST-08',
    entity: 'QUOTE_REQUEST',
    from: 'BIDDING',
    to: 'EXPIRED',
    invalid: 'DELIVERED',
    errorCode: 'ERR-RFQ-06',
  },
  {
    code: 'ST-09',
    entity: 'QUOTE_REQUEST',
    from: 'BIDDING',
    to: 'ACCEPTED',
    invalid: 'DELIVERED',
    errorCode: 'ERR-RFQ-06',
  },
  {
    code: 'ST-10',
    entity: 'QUOTE_REQUEST',
    from: 'ACCEPTED',
    to: 'IN_PRODUCTION',
    invalid: 'DELIVERED',
    errorCode: 'ERR-RFQ-06',
  },
  {
    code: 'ST-11',
    entity: 'QUOTE_REQUEST',
    from: 'IN_PRODUCTION',
    to: 'DELIVERED',
    invalid: 'CANCELLED',
    errorCode: 'ERR-RFQ-06',
  },
  {
    code: 'ST-12',
    entity: 'BID',
    from: null,
    to: 'SUBMITTED',
    invalid: 'WITHDRAWN',
    errorCode: 'ERR-BID-09',
  },
  {
    code: 'ST-13',
    entity: 'BID',
    from: 'SUBMITTED',
    to: 'SUBMITTED',
    invalid: 'VOID',
    errorCode: 'ERR-BID-09',
    bidVersionNo: 2,
  },
  {
    code: 'ST-14',
    entity: 'BID',
    from: 'SUBMITTED',
    to: 'WITHDRAWN',
    invalid: 'VOID',
    errorCode: 'ERR-BID-09',
  },
  {
    code: 'ST-15',
    entity: 'BID',
    from: 'WITHDRAWN',
    to: 'SUBMITTED',
    invalid: 'VOID',
    errorCode: 'ERR-BID-09',
    bidVersionNo: 2,
  },
  {
    code: 'ST-16',
    entity: 'BID',
    from: 'SUBMITTED',
    to: 'ACCEPTED',
    invalid: 'VOID',
    errorCode: 'ERR-BID-09',
  },
  {
    code: 'ST-17',
    entity: 'BID',
    from: 'SUBMITTED',
    to: 'REJECTED',
    invalid: 'VOID',
    errorCode: 'ERR-BID-09',
  },
  {
    code: 'ST-18',
    entity: 'BID',
    from: 'SUBMITTED',
    to: 'VOID',
    invalid: 'WITHDRAWN',
    errorCode: 'ERR-BID-09',
  },
  {
    code: 'ST-19',
    entity: 'ALLOTMENT',
    from: null,
    to: 'AWARDED',
    invalid: 'IN_PRODUCTION',
    errorCode: 'ERR-RFQ-17',
  },
  {
    code: 'ST-20',
    entity: 'ALLOTMENT',
    from: 'AWARDED',
    to: 'IN_PRODUCTION',
    invalid: 'DELIVERED',
    errorCode: 'ERR-RFQ-17',
  },
  {
    code: 'ST-21',
    entity: 'ALLOTMENT',
    from: 'IN_PRODUCTION',
    to: 'HANDED_OVER',
    invalid: 'DELIVERED',
    errorCode: 'ERR-RFQ-17',
  },
  {
    code: 'ST-22',
    entity: 'ALLOTMENT',
    from: 'HANDED_OVER',
    to: 'DELIVERED',
    invalid: 'AWARDED',
    errorCode: 'ERR-RFQ-17',
  },
] as const satisfies readonly MatrixCase[];

const EXTRA_VALID_SOURCES = [
  { ...MATRIX[5], from: 'BIDDING' },
  { ...MATRIX[6], from: 'BIDDING' },
] as const satisfies readonly MatrixCase[];

let dbUp = false;
let buyerId: string;
let artisanId: string;
const requestIds: string[] = [];

type Fixture = {
  quoteRequestId: string;
  entityId: string;
  initialStatus: TransitionState;
};

async function createFixture(testCase: MatrixCase, valid: boolean): Promise<Fixture> {
  const desiredStatus = valid ? (testCase.from ?? testCase.to) : testCase.invalid;
  const request = await prisma.quoteRequest.create({
    data: {
      buyerId,
      title: `Transition ${testCase.code} ${randomUUID()}`,
      status: testCase.entity === 'QUOTE_REQUEST' ? (desiredStatus as never) : 'BIDDING',
    },
  });
  requestIds.push(request.id);

  if (testCase.entity === 'QUOTE_REQUEST') {
    return {
      quoteRequestId: request.id,
      entityId: request.id,
      initialStatus: desiredStatus,
    };
  }

  const bid = await prisma.bid.create({
    data: {
      quoteRequestId: request.id,
      artisanId,
      status: testCase.entity === 'BID' ? (desiredStatus as never) : 'ACCEPTED',
    },
  });
  if (testCase.entity === 'BID') {
    return {
      quoteRequestId: request.id,
      entityId: bid.id,
      initialStatus: desiredStatus,
    };
  }

  const allotment = await prisma.allotment.create({
    data: {
      quoteRequestId: request.id,
      bidId: bid.id,
      artisanId,
      bidVersionNo: 1,
      quantity: 1,
      unitPrice: 1000,
      committedDate: new Date('2027-01-01T00:00:00.000Z'),
      status: desiredStatus as never,
    },
  });
  return {
    quoteRequestId: request.id,
    entityId: allotment.id,
    initialStatus: desiredStatus,
  };
}

function inputFor(
  testCase: MatrixCase,
  fixture: Fixture,
  guard?: TransitionGuard,
): TransitionInput {
  return {
    code: testCase.code,
    entityType: testCase.entity,
    entityId: fixture.entityId,
    quoteRequestId: fixture.quoteRequestId,
    actorId: buyerId,
    reason: 'matrix verification',
    bidVersionNo: testCase.bidVersionNo,
    guard,
  } as TransitionInput;
}

async function entityStatus(testCase: MatrixCase, entityId: string): Promise<TransitionState> {
  if (testCase.entity === 'QUOTE_REQUEST') {
    return (await prisma.quoteRequest.findUniqueOrThrow({ where: { id: entityId } })).status;
  }
  if (testCase.entity === 'BID') {
    return (await prisma.bid.findUniqueOrThrow({ where: { id: entityId } })).status;
  }
  return (await prisma.allotment.findUniqueOrThrow({ where: { id: entityId } })).status;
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
        displayName: 'Transition matrix buyer',
      },
    })
  ).id;
  artisanId = (
    await prisma.user.create({
      data: {
        email: `${randomUUID()}@example.test`,
        passwordHash: 'unused',
        role: 'ARTISAN',
        displayName: 'Transition matrix artisan',
      },
    })
  ).id;
});

afterAll(async () => {
  try {
    if (dbUp && buyerId) {
      await prisma.allotment.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.bidVersion.deleteMany({
        where: { bid: { quoteRequestId: { in: requestIds } } },
      });
      await prisma.bid.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.quoteRequest.deleteMany({ where: { id: { in: requestIds } } });
      await prisma.user.deleteMany({ where: { id: { in: [buyerId, artisanId] } } });
    }
  } finally {
    await prisma.$disconnect();
  }
});

beforeEach(({ skip }) => {
  if (!dbUp) skip('PostgreSQL is unavailable');
});

describe('TASK-RFQ-02 transition matrix ST-01…ST-22', () => {
  it('is exhaustive and remains synchronized with the exported rule table', () => {
    expect(MATRIX.map(({ code }) => code)).toEqual(Object.keys(TRANSITION_RULES));
    for (const testCase of MATRIX) {
      expect(TRANSITION_RULES[testCase.code]).toMatchObject({
        entity: testCase.entity,
        to: testCase.to,
      });
    }
  });

  it.each([...MATRIX, ...EXTRA_VALID_SOURCES])(
    '$code accepts $from → $to and appends one consistent history row',
    async (testCase) => {
      const fixture = await createFixture(testCase, true);
      await withTx((tx) => transition(tx, inputFor(testCase, fixture)));

      expect(await entityStatus(testCase, fixture.entityId)).toBe(testCase.to);
      const histories = await prisma.statusHistory.findMany({
        where: { entityType: testCase.entity, entityId: fixture.entityId },
      });
      expect(histories).toHaveLength(1);
      expect(histories[0]).toMatchObject({
        quoteRequestId: fixture.quoteRequestId,
        entityType: testCase.entity,
        entityId: fixture.entityId,
        fromStatus: testCase.from,
        toStatus: testCase.to,
        transitionCode: testCase.code,
        actorId: buyerId,
        reason: 'matrix verification',
        bidVersionNo: 'bidVersionNo' in testCase ? testCase.bidVersionNo : null,
      });
    },
  );

  it.each(MATRIX)(
    '$code rejects an invalid source with $errorCode and writes no history',
    async (testCase) => {
      const fixture = await createFixture(testCase, false);
      await expect(
        withTx((tx) => transition(tx, inputFor(testCase, fixture))),
      ).rejects.toMatchObject({ code: testCase.errorCode });
      expect(await entityStatus(testCase, fixture.entityId)).toBe(fixture.initialStatus);
      expect(
        await prisma.statusHistory.count({
          where: { entityType: testCase.entity, entityId: fixture.entityId },
        }),
      ).toBe(0);
    },
  );

  it.each(MATRIX)(
    '$code propagates guard failure and rolls back state/history',
    async (testCase) => {
      const fixture = await createFixture(testCase, true);
      const guardError = new AppError('ERR-SYS-03', `guard rejected ${testCase.code}`);
      const seen: unknown[] = [];
      const guard: TransitionGuard = (context) => {
        seen.push(context);
        throw guardError;
      };

      await expect(withTx((tx) => transition(tx, inputFor(testCase, fixture, guard)))).rejects.toBe(
        guardError,
      );
      expect(seen).toHaveLength(1);
      expect(seen[0]).toMatchObject({
        code: testCase.code,
        entityType: testCase.entity,
        entityId: fixture.entityId,
        quoteRequestId: fixture.quoteRequestId,
        currentStatus: testCase.from ?? testCase.to,
        targetStatus: testCase.to,
      });
      expect(await entityStatus(testCase, fixture.entityId)).toBe(fixture.initialStatus);
      expect(
        await prisma.statusHistory.count({
          where: { entityType: testCase.entity, entityId: fixture.entityId },
        }),
      ).toBe(0);
    },
  );

  it.each(MATRIX.filter(({ code }) => code === 'ST-13' || code === 'ST-15'))(
    '$code requires a positive bidVersionNo before writing',
    async (testCase) => {
      const fixture = await createFixture(testCase, true);
      const invalidInput = {
        ...inputFor(testCase, fixture),
        bidVersionNo: 0,
      } as TransitionInput;
      await expect(withTx((tx) => transition(tx, invalidInput))).rejects.toThrow(
        `${testCase.code} requires a positive integer bidVersionNo`,
      );
      expect(await entityStatus(testCase, fixture.entityId)).toBe(fixture.initialStatus);
      expect(await prisma.statusHistory.count({ where: { entityId: fixture.entityId } })).toBe(0);
    },
  );

  it('rejects programmer-level entity/request identity mismatches before writing', async () => {
    const testCase = MATRIX[13];
    const fixture = await createFixture(testCase, true);
    const unrelated = await prisma.quoteRequest.create({
      data: { buyerId, title: `Unrelated ${randomUUID()}`, status: 'BIDDING' },
    });
    requestIds.push(unrelated.id);

    await expect(
      withTx((tx) =>
        transition(tx, {
          ...inputFor(testCase, fixture),
          quoteRequestId: unrelated.id,
        }),
      ),
    ).rejects.toThrow('Request identity mismatch');
    await expect(
      withTx((tx) =>
        transition(tx, {
          ...inputFor(testCase, fixture),
          entityType: 'QUOTE_REQUEST',
        } as TransitionInput),
      ),
    ).rejects.toThrow('Transition entity type mismatch');

    expect(await entityStatus(testCase, fixture.entityId)).toBe(fixture.initialStatus);
    expect(await prisma.statusHistory.count({ where: { entityId: fixture.entityId } })).toBe(0);
  });

  it('serializes concurrent transitions and records the winning ST-02 exactly once', async () => {
    const testCase = MATRIX[1];
    const fixture = await createFixture(testCase, true);
    const results = await Promise.allSettled([
      withRequestLock(fixture.quoteRequestId, (tx) => transition(tx, inputFor(testCase, fixture))),
      withRequestLock(fixture.quoteRequestId, (tx) => transition(tx, inputFor(testCase, fixture))),
    ]);

    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
    const rejected = results.filter(({ status }) => status === 'rejected');
    expect(rejected).toHaveLength(1);
    expect(rejected[0]).toMatchObject({ reason: { code: 'ERR-RFQ-06' } });
    expect(await entityStatus(testCase, fixture.entityId)).toBe('SENT');
    expect(
      await prisma.statusHistory.count({
        where: { entityId: fixture.entityId, transitionCode: 'ST-02' },
      }),
    ).toBe(1);
  });
});
