// Job hết hạn yêu cầu báo giá ST-07 / ST-08 (FR-RFQ-11, ADR-04, design §6). Phụ trách: Huy.
import { prisma } from '../shared/db/prisma';
import { expireIfDue, expiryCandidateWhere } from '../modules/rfq';

export async function expireQuoteRequests(): Promise<void> {
  const now = new Date();
  const candidates = await prisma.quoteRequest.findMany({
    where: expiryCandidateWhere(now),
    select: { id: true },
    orderBy: { id: 'asc' },
  });

  for (const { id } of candidates) {
    // A competing operation owns expiry when this row is skipped; the next run retries it.
    try {
      await expireIfDue(id);
    } catch (err) {
      console.error('[job:expire-rfq]', id, err);
    }
  }
}
