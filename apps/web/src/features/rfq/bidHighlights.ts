import type { Schemas } from '../../shared/api/client';

type Bid = Pick<Schemas['BidCompareRow'], 'id' | 'status' | 'unitPrice' | 'completionDate'>;

/**
 * Marks the cheapest unit price and the earliest completion among the bids still open, so the
 * buyer sees the trade-off at a glance. Only worth showing when there are two or more to compare.
 */
export function bidHighlights(bids: Bid[]): Map<string, string[]> {
  const marks = new Map<string, string[]>();
  const open = bids.filter((bid) => bid.status === 'SUBMITTED');
  if (open.length < 2) return marks;
  const add = (id: string, mark: string) => marks.set(id, [...(marks.get(id) ?? []), mark]);
  const minPrice = Math.min(...open.map((bid) => bid.unitPrice));
  const minDate = open.map((bid) => bid.completionDate).sort()[0];
  // A mark every bid shares tells the buyer nothing, so it is only given when some bid lacks it.
  const cheapest = open.filter((bid) => bid.unitPrice === minPrice);
  const earliest = open.filter((bid) => bid.completionDate === minDate);
  if (cheapest.length < open.length) for (const bid of cheapest) add(bid.id, 'Giá thấp nhất');
  if (earliest.length < open.length) for (const bid of earliest) add(bid.id, 'Xong sớm nhất');
  return marks;
}
