import type { Schemas } from '../../shared/api/client';
import { formatDateTimeVN } from '../../shared/lib/format';
import { EmptyState, statusInfo } from '../../shared/ui';

type Item = Schemas['StatusHistoryItem'];

const KIND = { QUOTE_REQUEST: 'quoteRequest', BID: 'bid', ALLOTMENT: 'allotment' } as const;
const SUBJECT = { QUOTE_REQUEST: 'Yêu cầu', BID: 'Báo giá', ALLOTMENT: 'Phần việc' } as const;

/** One history line in words: "Báo giá Xưởng A: Đang hiệu lực → Đã chọn". */
export function describeTransition(item: Item, names: ReadonlyMap<string, string> = new Map()) {
  const kind = KIND[item.entityType];
  const label = (status: string) => statusInfo(kind, status).label;
  const owner = item.entityType === 'QUOTE_REQUEST' ? undefined : names.get(item.entityId);
  const subject = owner ? `${SUBJECT[item.entityType]} ${owner}` : SUBJECT[item.entityType];
  const change = item.fromStatus
    ? `${label(item.fromStatus)} → ${label(item.toStatus)}`
    : `tạo mới, ${label(item.toStatus)}`;
  const version = item.bidVersionNo ? ` (phiên bản ${item.bidVersionNo})` : '';
  return `${subject}: ${change}${version}`;
}

/**
 * Status history of a quote request, oldest first (FR-RFQ-22): request, bids and allotments as
 * the API returns them for this viewer. `names` maps a bid or allotment id to its workshop.
 */
export function StatusHistoryList({
  items,
  names,
}: {
  items: Item[];
  names?: ReadonlyMap<string, string>;
}) {
  if (!items.length) return <EmptyState title="Chưa có lịch sử" />;
  return (
    <ol className="grid gap-3">
      {items.map((item) => (
        <li key={item.id} className="border-l-2 border-brand-200 pl-3 text-sm">
          <p className="font-medium">{describeTransition(item, names)}</p>
          <p className="text-ink-muted">
            {item.actorName} · {formatDateTimeVN(item.createdAt)}
            {item.reason ? ` · ${item.reason}` : ''}
          </p>
        </li>
      ))}
    </ol>
  );
}
