import type {
  AllotmentStatus,
  BidStatus,
  HistoryEntityType,
  QuoteRequestStatus,
} from '@prisma/client';
import type { Tx } from '../../shared/db/prisma';
// Leaf import: the BID barrel re-exports bid.service, which imports shared/db/tx -> rfq.expiry -> this file.
import { bidErrors } from '../bid/bid.errors';
import { rfqErrors } from './rfq.errors';

const ADMIN_REVIEW_STATUSES: readonly QuoteRequestStatus[] = [
  'ACCEPTED',
  'IN_PRODUCTION',
  'DELIVERED',
  'CANCELLED',
  'EXPIRED',
];

/** FR-RFQ-24: only closed requests allow Admin to review sealed bid data. */
export function isClosedForAdminReview(status: QuoteRequestStatus): boolean {
  return ADMIN_REVIEW_STATUSES.includes(status);
}

export type TransitionState = QuoteRequestStatus | BidStatus | AllotmentStatus;

export type TransitionRule = {
  entity: HistoryEntityType;
  from: TransitionState | null | readonly TransitionState[];
  to: TransitionState;
  requiresBidVersionNo?: boolean;
};

/** SRS v1.2 §5.1–5.3. Operation-specific business guards remain in their services. */
export const TRANSITION_RULES = {
  'ST-01': { entity: 'QUOTE_REQUEST', from: null, to: 'DRAFT' },
  'ST-02': { entity: 'QUOTE_REQUEST', from: 'DRAFT', to: 'SENT' },
  'ST-03': { entity: 'QUOTE_REQUEST', from: 'SENT', to: 'BIDDING' },
  'ST-04': { entity: 'QUOTE_REQUEST', from: 'SENT', to: 'CANCELLED' },
  'ST-05': { entity: 'QUOTE_REQUEST', from: 'BIDDING', to: 'CANCELLED' },
  'ST-06': { entity: 'QUOTE_REQUEST', from: ['SENT', 'BIDDING'], to: 'CANCELLED' },
  'ST-07': { entity: 'QUOTE_REQUEST', from: ['SENT', 'BIDDING'], to: 'EXPIRED' },
  'ST-08': { entity: 'QUOTE_REQUEST', from: 'BIDDING', to: 'EXPIRED' },
  'ST-09': { entity: 'QUOTE_REQUEST', from: 'BIDDING', to: 'ACCEPTED' },
  'ST-10': { entity: 'QUOTE_REQUEST', from: 'ACCEPTED', to: 'IN_PRODUCTION' },
  'ST-11': { entity: 'QUOTE_REQUEST', from: 'IN_PRODUCTION', to: 'DELIVERED' },
  'ST-12': { entity: 'BID', from: null, to: 'SUBMITTED' },
  'ST-13': {
    entity: 'BID',
    from: 'SUBMITTED',
    to: 'SUBMITTED',
    requiresBidVersionNo: true,
  },
  'ST-14': { entity: 'BID', from: 'SUBMITTED', to: 'WITHDRAWN' },
  'ST-15': {
    entity: 'BID',
    from: 'WITHDRAWN',
    to: 'SUBMITTED',
    requiresBidVersionNo: true,
  },
  'ST-16': { entity: 'BID', from: 'SUBMITTED', to: 'ACCEPTED' },
  'ST-17': { entity: 'BID', from: 'SUBMITTED', to: 'REJECTED' },
  'ST-18': { entity: 'BID', from: 'SUBMITTED', to: 'VOID' },
  'ST-19': { entity: 'ALLOTMENT', from: null, to: 'AWARDED' },
  'ST-20': { entity: 'ALLOTMENT', from: 'AWARDED', to: 'IN_PRODUCTION' },
  'ST-21': { entity: 'ALLOTMENT', from: 'IN_PRODUCTION', to: 'HANDED_OVER' },
  'ST-22': { entity: 'ALLOTMENT', from: 'HANDED_OVER', to: 'DELIVERED' },
} as const satisfies Record<string, TransitionRule>;

export type TransitionCode = keyof typeof TRANSITION_RULES;
type VersionedTransitionCode = 'ST-13' | 'ST-15';

export type TransitionGuardContext = Readonly<{
  tx: Tx;
  code: TransitionCode;
  entityType: HistoryEntityType;
  entityId: string;
  quoteRequestId: string;
  currentStatus: TransitionState | null;
  targetStatus: TransitionState;
}>;

/** A guard succeeds by returning and rejects by throwing its operation-specific AppError. */
export type TransitionGuard = (context: TransitionGuardContext) => void | Promise<void>;

type TransitionInputBase = {
  entityType: HistoryEntityType;
  entityId: string;
  quoteRequestId: string;
  actorId?: string | null;
  reason?: string;
  /** Called after identity/source-state validation and before any state/history write. */
  guard?: TransitionGuard;
};

export type TransitionInput =
  | (TransitionInputBase & {
      code: VersionedTransitionCode;
      /** SRS requires the new/current version in StatusHistory for ST-13 and ST-15. */
      bidVersionNo: number;
    })
  | (TransitionInputBase & {
      code: Exclude<TransitionCode, VersionedTransitionCode>;
      bidVersionNo?: never;
    });

function invalidTransition(entityType: HistoryEntityType, status: TransitionState | null) {
  const displayStatus = status ?? '–';
  if (entityType === 'BID') {
    return bidErrors.create('ERR-BID-09', {
      params: { status: displayStatus },
      details: { status },
    });
  }
  if (entityType === 'ALLOTMENT') {
    return rfqErrors.create('ERR-RFQ-17', {
      params: { status: displayStatus },
      details: { status },
    });
  }
  return rfqErrors.create('ERR-RFQ-06', {
    params: { status: displayStatus },
    details: { status },
  });
}

function entityNotFound(entityType: HistoryEntityType) {
  return entityType === 'BID' ? bidErrors.create('ERR-BID-10') : rfqErrors.create('ERR-RFQ-15');
}

/**
 * Applies exactly one SRS transition and appends exactly one StatusHistory row atomically.
 * Call inside the entity creation transaction for ST-01/ST-12/ST-19; otherwise call inside
 * `withRequestLock`. The caller owns operation-specific field updates and business guards.
 */
export async function transition(tx: Tx, input: TransitionInput): Promise<void> {
  const rule = TRANSITION_RULES[input.code] as TransitionRule | undefined;
  if (!rule) throw new Error(`Unknown transition code: ${String(input.code)}`);
  if (rule.entity !== input.entityType) throw new Error('Transition entity type mismatch');

  let row: { status: TransitionState; quoteRequestId: string } | null;
  if (input.entityType === 'QUOTE_REQUEST') {
    const request = await tx.quoteRequest.findUnique({
      where: { id: input.entityId },
      select: { status: true, id: true },
    });
    row = request ? { status: request.status, quoteRequestId: request.id } : null;
  } else if (input.entityType === 'BID') {
    row = await tx.bid.findUnique({
      where: { id: input.entityId },
      select: { status: true, quoteRequestId: true },
    });
  } else {
    row = await tx.allotment.findUnique({
      where: { id: input.entityId },
      select: { status: true, quoteRequestId: true },
    });
  }

  if (!row) throw entityNotFound(input.entityType);
  const current = row.status;
  if (row.quoteRequestId !== input.quoteRequestId) throw new Error('Request identity mismatch');

  const creation = rule.from === null;
  const priorCreation =
    creation && row
      ? await tx.statusHistory.count({
          where: { entityType: input.entityType, entityId: input.entityId },
        })
      : 0;
  if (
    'requiresBidVersionNo' in rule &&
    (!Number.isInteger(input.bidVersionNo) || (input.bidVersionNo ?? 0) < 1)
  ) {
    throw new TypeError(`${input.code} requires a positive integer bidVersionNo`);
  }

  if (input.guard) {
    await input.guard(
      Object.freeze({
        tx,
        code: input.code,
        entityType: input.entityType,
        entityId: input.entityId,
        quoteRequestId: input.quoteRequestId,
        currentStatus: current,
        targetStatus: rule.to,
      }),
    );
  }

  const allowed = creation
    ? current === rule.to && priorCreation === 0
    : Array.isArray(rule.from)
      ? rule.from.includes(current as never)
      : rule.from === current;
  if (!allowed) throw invalidTransition(input.entityType, current);

  if (input.entityType === 'QUOTE_REQUEST' && current !== rule.to) {
    await tx.quoteRequest.update({
      where: { id: input.entityId },
      data: { status: rule.to as QuoteRequestStatus, version: { increment: 1 } },
    });
  } else if (input.entityType === 'BID' && current !== rule.to) {
    await tx.bid.update({
      where: { id: input.entityId },
      data: { status: rule.to as BidStatus },
    });
  } else if (input.entityType === 'ALLOTMENT' && current !== rule.to) {
    await tx.allotment.update({
      where: { id: input.entityId },
      data: { status: rule.to as AllotmentStatus },
    });
  }

  await tx.statusHistory.create({
    data: {
      quoteRequestId: input.quoteRequestId,
      entityType: input.entityType,
      entityId: input.entityId,
      fromStatus: creation ? null : current,
      toStatus: rule.to,
      transitionCode: input.code,
      actorId: input.actorId ?? null,
      reason: input.reason,
      bidVersionNo: input.bidVersionNo,
    },
  });
}
