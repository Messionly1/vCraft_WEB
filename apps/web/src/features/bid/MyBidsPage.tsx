import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLoad } from '../../shared/api/useLoad';
import { useLiveNews } from '../../shared/api/useLiveNews';
import { formatCalendarDate, formatThousands, formatVnd } from '../../shared/lib/format';
import {
  ButtonLink,
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  LiveBadge,
  PageHeader,
  Pagination,
  Select,
  SkeletonGrid,
  StatusBadge,
  statusInfo,
} from '../../shared/ui';
import { listMyBids } from './api';
import { ownBidChange } from '../rfq/liveChanges';
import { EmptyEnvelopeArt } from '../rfq/visual/EmptyArt';
import type { Schemas } from '../../shared/api/client';

const statuses: Array<{ value: Schemas['BidStatus'] | ''; label: string }> = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'SUBMITTED', label: 'Đã gửi' },
  { value: 'WITHDRAWN', label: 'Đã rút' },
  { value: 'ACCEPTED', label: 'Được chọn' },
  { value: 'REJECTED', label: 'Không được chọn' },
  { value: 'VOID', label: 'Đã hủy' },
];

export default function MyBidsPage() {
  const [params, setParams] = useSearchParams();
  const rawStatus = params.get('status') ?? '';
  const status = statuses.some((option) => option.value === rawStatus)
    ? (rawStatus as Schemas['BidStatus'] | '')
    : '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const load = useCallback(
    (signal: AbortSignal) => listMyBids({ status: status || undefined, page }, signal),
    [status, page],
  );
  // The buyer's decision (chosen / not chosen) shows up here without reloading.
  const { resource, reload } = useLoad(load, { liveMs: 15_000 });
  useLiveNews(resource.status === 'ready' ? resource.data.items : undefined, (before, after) => {
    const old = new Map(before.map((bid) => [bid.id, bid.status]));
    return after.flatMap((bid) => {
      const was = old.get(bid.id);
      return was
        ? ownBidChange(was, bid.status).map(
            (line) => `${bid.quoteRequest.title}: ${line.toLowerCase()}`,
          )
        : [];
    });
  });

  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Báo giá của tôi"
        description="Theo dõi báo giá và trạng thái yêu cầu."
        actions={<LiveBadge />}
      />
      <div className="max-w-sm">
        <label className="mb-1.5 block text-sm font-medium" htmlFor="bid-status">
          Lọc trạng thái
        </label>
        <Select
          id="bid-status"
          value={status}
          onChange={(event) => {
            const next = new URLSearchParams(params);
            if (event.target.value) next.set('status', event.target.value);
            else next.delete('status');
            next.delete('page');
            setParams(next);
          }}
        >
          {statuses.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>
      {resource.status === 'loading' && <SkeletonGrid count={3} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          {resource.data.items.length ? (
            <ul className="grid min-w-0 gap-3">
              {resource.data.items.map((bid) => (
                <Card as="li" key={bid.id} accent={statusInfo('bid', bid.status).tone}>
                  <CardBody className="gap-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <Link
                        className="inline-flex min-h-touch items-center min-w-0 break-words font-display text-lg font-semibold text-brand-dark hover:text-accent"
                        to={`/xuong/bao-gia/${bid.id}`}
                      >
                        {bid.quoteRequest.title}
                      </Link>
                      <StatusBadge kind="bid" status={bid.status} />
                    </div>
                    <div className="grid gap-1 text-sm text-ink-muted sm:grid-cols-2">
                      <span>{formatVnd(bid.unitPrice)} / chiếc</span>
                      <span>Nhận {formatThousands(bid.quantity)} chiếc</span>
                      <span>Hoàn thành {formatCalendarDate(bid.completionDate)}</span>
                      <span>Phiên bản {bid.currentVersion}</span>
                    </div>
                    <p className="text-sm text-ink-muted">
                      Yêu cầu: <StatusBadge kind="quoteRequest" status={bid.quoteRequest.status} />
                    </p>
                    {bid.quoteRequest.cancelReason && (
                      <p className="rounded-control bg-danger-soft p-2 text-sm">
                        Ban quản lý hủy yêu cầu: {bid.quoteRequest.cancelReason}
                      </p>
                    )}
                    {bid.status === 'SUBMITTED' && (
                      <ButtonLink variant="secondary" to={`/xuong/bao-gia/${bid.id}/sua`}>
                        Sửa hoặc rút báo giá
                      </ButtonLink>
                    )}
                    <ButtonLink variant="ghost" to={`/xuong/bao-gia/${bid.id}/lich-su`}>
                      Lịch sử phiên bản
                    </ButtonLink>
                    {bid.status === 'WITHDRAWN' && (
                      <ButtonLink variant="secondary" to={`/xuong/bao-gia/${bid.id}/sua`}>
                        Sửa hoặc gửi lại báo giá
                      </ButtonLink>
                    )}
                  </CardBody>
                </Card>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={<EmptyEnvelopeArt />}
              title={status ? 'Chưa có báo giá ở trạng thái này' : 'Bạn chưa gửi báo giá'}
            />
          )}
          <Pagination meta={resource.data.meta} />
        </>
      )}
    </section>
  );
}
