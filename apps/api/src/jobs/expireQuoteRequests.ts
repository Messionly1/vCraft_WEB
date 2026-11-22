// Job hết hạn yêu cầu báo giá ST-07 / ST-08 (FR-RFQ-11, ADR-04, design §6). Phụ trách: Huy.
import { prisma } from '../shared/db/prisma';
import { withRequestLock } from '../shared/db/tx';

export async function expireQuoteRequests(): Promise<void> {
  const candidates = await prisma.quoteRequest.findMany({
    where: {
      status: { in: ['SENT', 'BIDDING'] },
      bidClosesAt: { lte: new Date() },
    },
    select: { id: true },
    orderBy: { id: 'asc' },
  });

  for (const { id } of candidates) {
    // withRequestLock re-reads the row and applies ST-07/ST-08 after FOR UPDATE.
    // A competing operation owns expiry when this row is skipped; the next run retries it.
    await withRequestLock(id, async () => undefined, {
      skipLocked: true,
      continueAfterExpiry: true,
    });
  }
}
