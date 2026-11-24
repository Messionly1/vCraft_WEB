import type { QuoteRequest } from '@prisma/client';
import type { Tx } from '../../shared/db/prisma';
import { notifyMany } from '../ntf';
import { rfqNotificationSummaries } from './rfq.notifications';
import { transition } from './rfq.state';

export const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

/** Select only requests that can transition to Expired at the supplied time. */
export function expiryCandidateWhere(now: Date) {
  return {
    bidClosesAt: { lte: now },
    OR: [
      { status: 'SENT' as const },
      {
        status: 'BIDDING' as const,
        bidClosesAt: { lte: new Date(now.getTime() - SEVEN_DAYS) },
      },
      { status: 'BIDDING' as const, bids: { none: { status: 'SUBMITTED' as const } } },
    ],
  };
}

/** Called only after QuoteRequest FOR UPDATE, in the same transaction. */
export async function applyExpiryIfDue(
  tx: Tx,
  request: QuoteRequest,
  now: Date = new Date(),
): Promise<boolean> {
  if (!['SENT', 'BIDDING'].includes(request.status) || !request.bidClosesAt) return false;
  if (now.getTime() < request.bidClosesAt.getTime()) return false;
  const submitted = await tx.bid.findMany({
    where: { quoteRequestId: request.id, status: 'SUBMITTED' },
    select: { id: true, artisanId: true },
  });
  const code =
    submitted.length === 0
      ? 'ST-07'
      : request.status === 'BIDDING' && now.getTime() >= request.bidClosesAt.getTime() + SEVEN_DAYS
        ? 'ST-08'
        : null;
  if (!code) return false;

  await transition(tx, {
    code,
    entityType: 'QUOTE_REQUEST',
    entityId: request.id,
    quoteRequestId: request.id,
  });
  await tx.quoteRequest.update({
    where: { id: request.id },
    data: { expiredAt: now },
  });
  for (const bid of submitted) {
    await transition(tx, {
      code: 'ST-18',
      entityType: 'BID',
      entityId: bid.id,
      quoteRequestId: request.id,
    });
  }
  await notifyMany(
    tx,
    [request.buyerId, ...new Set(submitted.map((bid) => bid.artisanId))].map((recipientId) => ({
      recipientId,
      type: 'NTF_10',
      summary: rfqNotificationSummaries.requestExpired(request.title),
      targetType: 'QUOTE_REQUEST',
      targetId: request.id,
      quoteRequestId: request.id,
    })),
  );
  return true;
}
