import { useCallback, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AllotmentFanProgress } from './visual/AllotmentFanProgress';
import { AllotmentRiver, AllotmentWharves } from './visual/AllotmentRiver';
import { WHARVES } from './visual/allotmentRiverMath';
import { useLoad } from '../../shared/api/useLoad';
import { formatCalendarDate, formatThousands, formatVnd } from '../../shared/lib/format';
import {
  Card,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Pagination,
  SkeletonText,
  StatusBadge,
  cn,
  parsePageParam,
  statusInfo,
} from '../../shared/ui';
import type { Schemas } from '../../shared/api/client';
import { listMyAllotments } from './api';

type AllotmentStatus = Schemas['AllotmentStatus'];
type Counts = Partial<Record<AllotmentStatus, number>> & { all?: number };

const STATUS_VALUES = WHARVES.map((wharf) => wharf.status);

// One light request per wharf (page 1, only meta.total is used) so the river shows how many
// allotments are moored at each stop, whatever filter the list below is on.
async function loadCounts(signal: AbortSignal): Promise<Counts> {
  const [all, ...each] = await Promise.all([
    listMyAllotments({ page: 1 }, signal),
    ...STATUS_VALUES.map((status) => listMyAllotments({ page: 1, status }, signal)),
  ]);
  const counts: Counts = { all: all.meta.total };
  STATUS_VALUES.forEach((status, index) => {
    counts[status] = each[index]!.meta.total;
  });
  return counts;
}

export default function MyAllotmentsPage() {
  const [params] = useSearchParams();
  const page = parsePageParam(params.get('page'));
  const statusParam = params.get('status') ?? '';
  const status = STATUS_VALUES.includes(statusParam as AllotmentStatus)
    ? (statusParam as AllotmentStatus)
    : undefined;
  const load = useCallback(
    (signal: AbortSignal) => listMyAllotments({ page, status }, signal),
    [page, status],
  );
  const { resource, reload } = useLoad(load);
  const { resource: counts } = useLoad(loadCounts);
  const river = useRef<HTMLDivElement>(null);
  // On a phone the wharves may scroll sideways: keep the chosen one in view.
  useEffect(() => {
    river.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [status]);

  /** Link for a wharf; the wharf already chosen links back to "all", so a second tap clears the filter. */
  function hrefFor(next?: AllotmentStatus) {
    const query = new URLSearchParams(params);
    query.delete('page');
    if (next && next !== status) query.set('status', next);
    else query.delete('status');
    const text = query.toString();
    return text ? `?${text}` : '?';
  }

  const countValues = counts.status === 'ready' ? counts.data : {};

  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Phần việc của tôi"
        description="Mỗi phần việc là một chuyến thuyền chở quạt: nhận việc, làm ở xưởng, bàn giao, tới tay người mua."
      />
      <Card padded className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-brand-dark">Bến sông phần việc</h2>
          <Link
            to={hrefFor()}
            aria-current={status ? undefined : 'page'}
            className={cn(
              'inline-flex min-h-touch items-center rounded-pill border px-4 text-sm font-semibold motion-safe:transition-colors',
              status
                ? 'border-paper-edge bg-paper-light text-ink-muted hover:border-brand hover:text-brand'
                : 'border-brand bg-brand text-paper-light',
            )}
          >
            Tất cả{countValues.all != null ? ` · ${countValues.all}` : ''}
          </Link>
        </div>
        <div ref={river} className="-mx-1 overflow-x-auto px-1 pb-1">
          <AllotmentWharves
            className="min-w-[19rem]"
            counts={countValues}
            active={status}
            hrefFor={hrefFor}
          />
        </div>
        <p className="text-xs text-ink-muted">
          Chạm một bến để xem các phần việc đang đậu ở đó; chạm lại để bỏ lọc.
        </p>
      </Card>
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
                    <div className="min-w-0">
                      <Link
                        className="inline-flex min-h-touch items-center font-display text-lg font-bold text-brand-dark hover:text-accent"
                        to={`/xuong/phan-viec/${allotment.id}`}
                      >
                        {allotment.quoteRequest.title}
                      </Link>
                      <p className="text-sm text-ink-muted">
                        {formatThousands(allotment.quantity)} chiếc ·{' '}
                        {formatVnd(allotment.unitPrice)}
                        /chiếc
                      </p>
                    </div>
                    <StatusBadge kind="allotment" status={allotment.status} />
                  </div>
                  <AllotmentRiver
                    compact
                    status={allotment.status}
                    isOverdue={allotment.isOverdue}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <AllotmentFanProgress
                      percent={allotment.progressPercent}
                      isOverdue={allotment.isOverdue}
                      compact
                    />
                    <p className="text-sm">
                      <span className="text-ink-muted">Hoàn thành cam kết</span>
                      <br />
                      <strong>{formatCalendarDate(allotment.committedDate)}</strong>
                    </p>
                  </div>
                </Card>
              ))}
            </ul>
            <Pagination meta={resource.data.meta} />
          </>
        ) : (
          <EmptyState
            title={status ? 'Bến này đang trống' : 'Chưa có phần việc'}
            description={
              status
                ? 'Không có phần việc nào ở trạng thái này. Chạm “Tất cả” để xem mọi phần việc.'
                : 'Khi người mua chốt báo giá của xưởng, phần việc sẽ cập bến tại đây.'
            }
          />
        ))}
    </section>
  );
}
