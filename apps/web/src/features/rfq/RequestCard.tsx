import { Link } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { formatCalendarDate, formatThousands } from '../../shared/lib/format';
import { Card, CardBody, StatusBadge } from '../../shared/ui';
import { IncenseCountdown } from './visual/IncenseCountdown';
import { RequestStatusFan } from './visual/RequestStatusFan';
import { SealedEnvelopes } from './visual/SealedEnvelopes';

export function RequestCard({ item }: { item: Schemas['QuoteRequestSummary'] }) {
  return (
    <Card as="li" interactive className="h-full min-w-0">
      <CardBody className="h-full gap-3">
        <div className="flex items-center gap-1">
          <RequestStatusFan status={item.status} size="sm" />
          <StatusBadge kind="quoteRequest" status={item.status} />
        </div>
        <Link
          to={`/san-yeu-cau/${encodeURIComponent(item.id)}`}
          className="inline-flex min-h-touch min-w-0 items-center break-words font-display text-lg font-semibold leading-snug text-brand-dark hover:text-accent"
        >
          {item.title}
        </Link>
        <p className="text-sm text-ink-muted">
          {item.category?.name ?? 'Chưa phân loại'} · {formatThousands(item.quantity)} chiếc
        </p>
        <dl className="grid gap-2 text-sm">
          <div>
            <dt className="inline text-ink-muted">Hạn nhận báo giá: </dt>
            <dd className="inline font-medium">{formatCalendarDate(item.bidDeadline)}</dd>
            {item.isAcceptingBids && (
              <dd className="mt-1.5 pl-4">
                <IncenseCountdown
                  bidDeadline={item.bidDeadline}
                  postedAt={item.postedAt}
                  size="sm"
                />
              </dd>
            )}
          </div>
          <div>
            <dt className="sr-only">Báo giá hiệu lực</dt>
            <dd>
              <SealedEnvelopes count={item.bidCount} compact />
            </dd>
          </div>
        </dl>
        <div className="mt-auto flex flex-wrap gap-2 text-xs font-semibold">
          {item.isMatch && (
            <span className="rounded-pill bg-success-soft px-2.5 py-1 text-success">Phù hợp</span>
          )}
          {item.hasMyBid && (
            <span className="rounded-pill bg-brand-100 px-2.5 py-1 text-brand-800">
              Bạn đã báo giá
            </span>
          )}
          {!item.isAcceptingBids && ['SENT', 'BIDDING'].includes(item.status) && (
            <span className="rounded-pill bg-warning-soft px-2.5 py-1 text-warning">
              Đã hết hạn nhận báo giá
            </span>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
