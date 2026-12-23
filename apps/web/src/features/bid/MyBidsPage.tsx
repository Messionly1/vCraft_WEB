import { useCallback, useEffect, useRef } from 'react';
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
  SkeletonGrid,
  STATUS,
  StatusBadge,
  cn,
  statusInfo,
} from '../../shared/ui';
import { bidNextStep, type BidNextStep } from './bidNextStep';
import { listMyBids } from './api';
import { ownBidChange } from '../rfq/liveChanges';
import { EmptyEnvelopeArt } from '../rfq/visual/EmptyArt';
import type { Schemas } from '../../shared/api/client';

// Chip labels come from the same table as the badges, so "Đang hiệu lực" reads the same in both.
const statuses: Array<{ value: Schemas['BidStatus'] | ''; label: string }> = [
  { value: '', label: 'Tất cả' },
  ...(Object.keys(STATUS.bid) as Array<Schemas['BidStatus']>).map((value) => ({
    value,
    label: STATUS.bid[value].label,
  })),
];

export default function MyBidsPage() {
  const [params] = useSearchParams();
  const rawStatus = params.get('status') ?? '';
  const status = statuses.some((option) => option.value === rawStatus)
    ? (rawStatus as Schemas['BidStatus'] | '')
    : '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const chips = useRef<HTMLElement>(null);
  // On a phone the chip row scrolls sideways: bring the chosen filter into view.
  useEffect(() => {
    chips.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [status]);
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
      {/* Chips like SCR-32: one tap, and the states that exist are visible at once. */}
      <nav
        ref={chips}
        aria-label="Lọc theo trạng thái"
        className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
      >
        <ul className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
          {statuses.map((option) => {
            const active = option.value === status;
            return (
              <li key={option.value || 'all'}>
                <Link
                  to={option.value ? `?status=${option.value}` : '?'}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-touch items-center whitespace-nowrap rounded-pill border px-4 text-sm font-semibold motion-safe:transition-colors',
                    active
                      ? 'border-brand bg-brand text-paper-light'
                      : 'border-paper-edge bg-paper-light text-ink-muted hover:border-brand hover:text-brand',
                  )}
                >
                  {option.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {resource.status === 'loading' && <SkeletonGrid count={3} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          {resource.data.items.length ? (
            <ul className="grid min-w-0 gap-4 lg:grid-cols-2">
              {resource.data.items.map((bid) => {
                const step = bidNextStep(bid);
                return (
                  <Card
                    as="li"
                    key={bid.id}
                    className="flex min-w-0 flex-col"
                    accent={statusInfo('bid', bid.status).tone}
                  >
                    <CardBody className="flex-1 gap-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <Link
                          className="inline-flex min-h-touch min-w-[12rem] flex-1 items-center break-words font-display text-lg font-semibold text-brand-dark hover:text-accent"
                          to={`/xuong/bao-gia/${bid.id}`}
                        >
                          {bid.quoteRequest.title}
                        </Link>
                        <StatusBadge kind="bid" status={bid.status} />
                      </div>
                      <p className="text-sm text-ink-muted">
                        <span className="font-semibold tabular-nums text-ink">
                          {formatVnd(bid.unitPrice)}
                        </span>{' '}
                        / chiếc · {formatThousands(bid.quantity)} chiếc ·{' '}
                        <span className="tabular-nums">
                          {formatVnd(bid.unitPrice * bid.quantity)}
                        </span>
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
                        <span>Xong {formatCalendarDate(bid.completionDate)}</span>
                        <span className="inline-flex items-center gap-1.5">
                          Yêu cầu
                          <StatusBadge kind="quoteRequest" status={bid.quoteRequest.status} />
                        </span>
                      </div>
                      {bid.quoteRequest.cancelReason && (
                        <p className="rounded-control bg-danger-soft p-2 text-sm">
                          {bid.quoteRequest.cancelledBy === 'ADMIN'
                            ? 'Ban quản lý hủy yêu cầu: '
                            : 'Bên mua hủy yêu cầu: '}
                          {bid.quoteRequest.cancelReason}
                        </p>
                      )}
                      <NextStepBand step={step} />
                      <div className="-mb-1 -ml-2 flex flex-wrap items-center text-sm">
                        <ButtonLink
                          variant="ghost"
                          size="sm"
                          className="!px-2"
                          to={`/xuong/bao-gia/${bid.id}`}
                        >
                          Mở báo giá
                        </ButtonLink>
                        <ButtonLink
                          variant="ghost"
                          size="sm"
                          className="!px-2"
                          to={`/xuong/bao-gia/${bid.id}/lich-su`}
                        >
                          {bid.currentVersion > 1
                            ? `Lịch sử ${bid.currentVersion} phiên bản`
                            : 'Lịch sử phiên bản'}
                        </ButtonLink>
                      </div>
                    </CardBody>
                  </Card>
                );
              })}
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

const STEP_TONE: Record<BidNextStep['tone'], string> = {
  act: 'border-brand bg-brand-50',
  wait: 'border-paper-edge bg-paper',
  done: 'border-paper-edge bg-paper',
};

/** "Việc tiếp theo": one line on what the workshop does now, with the button for it. */
function NextStepBand({ step }: { step: BidNextStep }) {
  return (
    <div
      className={cn(
        'mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-control border-l-4 px-3 py-2',
        STEP_TONE[step.tone],
      )}
    >
      <p className="min-w-0 flex-1 basis-56 text-sm">
        <span className="sr-only">Việc tiếp theo: </span>
        {step.text}
      </p>
      {step.cta && (
        <ButtonLink
          to={step.cta.to}
          size="sm"
          variant={step.tone === 'act' ? 'primary' : 'secondary'}
        >
          {step.cta.label}
        </ButtonLink>
      )}
    </div>
  );
}
