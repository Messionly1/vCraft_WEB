// What changed between two background refreshes of an RFQ page, as short Vietnamese lines for a toast.
// Pure functions: the pages keep the previous snapshot and announce only what another person did
// (a workshop sent, edited or withdrew a bid; the buyer accepted; an allotment moved on).
import { statusInfo } from '../../shared/ui/status';

type BidLike = { id: string; status: string; currentVersion: number; artisan: { name: string } };
type AllotmentLike = {
  id: string;
  status: string;
  progressPercent?: number;
  artisan?: { name: string } | null;
};

export function bidChanges(before: readonly BidLike[], after: readonly BidLike[]): string[] {
  const previous = new Map(before.map((bid) => [bid.id, bid]));
  const lines: string[] = [];
  for (const bid of after) {
    const old = previous.get(bid.id);
    const name = bid.artisan.name;
    if (!old) lines.push(`${name} vừa gửi báo giá mới`);
    else if (old.status !== bid.status && bid.status === 'WITHDRAWN')
      lines.push(`${name} đã rút báo giá`);
    else if (old.currentVersion < bid.currentVersion)
      lines.push(`${name} vừa sửa báo giá (phiên bản ${bid.currentVersion})`);
  }
  return lines;
}

export function requestStatusChange(before: string, after: string): string[] {
  if (before === after) return [];
  return [`Yêu cầu chuyển sang "${statusInfo('quoteRequest', after).label}"`];
}

const ALLOTMENT_NEWS: Record<string, string> = {
  IN_PRODUCTION: 'bắt đầu sản xuất',
  HANDED_OVER: 'báo đã bàn giao hàng',
  DELIVERED: 'được xác nhận đã nhận hàng',
};

export function allotmentChanges(
  before: readonly AllotmentLike[],
  after: readonly AllotmentLike[],
): string[] {
  const previous = new Map(before.map((item) => [item.id, item]));
  const lines: string[] = [];
  for (const item of after) {
    const old = previous.get(item.id);
    const name = item.artisan?.name ?? 'Xưởng';
    if (!old) continue;
    if (old.status !== item.status) {
      lines.push(
        `${name} ${ALLOTMENT_NEWS[item.status] ?? statusInfo('allotment', item.status).label}`,
      );
    } else if ((item.progressPercent ?? 0) > (old.progressPercent ?? 0)) {
      lines.push(`${name} cập nhật tiến độ ${item.progressPercent}%`);
    }
  }
  return lines;
}

/** The workshop's own bid: the buyer's decision is the news. */
export function ownBidChange(before: string, after: string): string[] {
  if (before === after) return [];
  if (after === 'ACCEPTED') return ['Người mua đã chọn báo giá của bạn'];
  if (after === 'REJECTED') return ['Người mua đã chốt với hộ khác'];
  return [`Báo giá chuyển sang "${statusInfo('bid', after).label}"`];
}
