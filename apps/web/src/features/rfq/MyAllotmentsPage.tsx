import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AllotmentFanProgress } from './visual/AllotmentFanProgress';
import { useLoad } from '../../shared/api/useLoad';
import { formatCalendarDate, formatThousands, formatVnd } from '../../shared/lib/format';
import {
  Card,
  EmptyState,
  ErrorBanner,
  FormField,
  PageHeader,
  Pagination,
  Select,
  SkeletonText,
  StatusBadge,
  parsePageParam,
  statusInfo,
} from '../../shared/ui';
import type { Schemas } from '../../shared/api/client';
import { listMyAllotments } from './api';

const STATUSES: Array<{ value: Schemas['AllotmentStatus'] | ''; label: string }> = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'AWARDED', label: 'Được giao' },
  { value: 'IN_PRODUCTION', label: 'Đang sản xuất' },
  { value: 'HANDED_OVER', label: 'Đã bàn giao' },
  { value: 'DELIVERED', label: 'Đã nhận hàng' },
];

export default function MyAllotmentsPage() {
  const [params, setParams] = useSearchParams();
  const page = parsePageParam(params.get('page'));
  const statusParam = params.get('status') ?? '';
  const status = STATUSES.some((item) => item.value === statusParam)
    ? (statusParam as Schemas['AllotmentStatus'] | '')
    : '';
  const load = useCallback(
    (signal: AbortSignal) => listMyAllotments({ page, status: status || undefined }, signal),
    [page, status],
  );
  const { resource, reload } = useLoad(load);

  function setStatus(value: string) {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (value) next.set('status', value);
    else next.delete('status');
    setParams(next);
  }

  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Phần việc của tôi"
        description="Theo dõi các phần việc đã được giao cho xưởng."
      />
      <FormField label="Lọc theo trạng thái">
        <Select value={status} onChange={(event) => setStatus(event.target.value)}>
          {STATUSES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </Select>
      </FormField>
      {resource.status === 'loading' && <SkeletonText lines={7} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' &&
        (resource.data.items.length ? (
          <>
            <ul className="grid gap-3 sm:grid-cols-2">
              {resource.data.items.map((allotment) => (
                <Card
                  as="li"
                  key={allotment.id}
                  padded
                  className="grid gap-3"
                  accent={statusInfo('allotment', allotment.status).tone}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        className="inline-flex min-h-touch items-center font-display text-lg font-bold text-brand-dark hover:text-accent"
                        to={`/xuong/phan-viec/${allotment.id}`}
                      >
                        {allotment.quoteRequest.title}
                      </Link>
                      <p className="text-sm text-ink-muted">
                        {formatThousands(allotment.quantity)} chiếc ·{' '}
                        {formatVnd(allotment.unitPrice)}/chiếc
                      </p>
                    </div>
                    <StatusBadge kind="allotment" status={allotment.status} />
                  </div>
                  <p className="text-sm">
                    Hoàn thành cam kết: {formatCalendarDate(allotment.committedDate)}
                  </p>
                  <AllotmentFanProgress
                    percent={allotment.progressPercent}
                    isOverdue={allotment.isOverdue}
                    compact
                  />
                </Card>
              ))}
            </ul>
            <Pagination meta={resource.data.meta} />
          </>
        ) : (
          <EmptyState
            title="Chưa có phần việc"
            description="Phần việc được giao sẽ xuất hiện tại đây."
          />
        ))}
    </section>
  );
}
