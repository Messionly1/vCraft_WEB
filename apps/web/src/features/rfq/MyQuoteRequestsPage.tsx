import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import {
  formatCalendarDate,
  formatDateTimeVN,
  formatThousands,
  vietnamToday,
} from '../../shared/lib/format';
import {
  Button,
  ButtonLink,
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Pagination,
  SkeletonGrid,
  STATUS,
  StatusBadge,
  parsePageParam,
  cn,
  useConfirm,
  statusInfo,
} from '../../shared/ui';
import { cancelQuoteRequest, deleteQuoteRequest, listMyQuoteRequests } from './api';
import { FoldedFanArt } from './visual/EmptyArt';
import { RequestStatusFan } from './visual/RequestStatusFan';
import { CancelRequestDialog } from './CancelRequestDialog';
import { previousPageAfterRemoval } from './requestForm';
import { nextStep, type NextStep } from './nextStep';

type RequestStatus = Schemas['QuoteRequestStatus'];
const statuses = Object.keys(STATUS.quoteRequest) as RequestStatus[];

export default function MyQuoteRequestsPage() {
  const askConfirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const value = params.get('status');
  const status = statuses.includes(value as RequestStatus) ? (value as RequestStatus) : undefined;
  const page = parsePageParam(params.get('page'));
  const load = useCallback(
    (signal: AbortSignal) => listMyQuoteRequests({ status, page }, signal),
    [status, page],
  );
  const { resource, reload } = useLoad(load);
  const [pending, setPending] = useState<string>();
  const [cancelling, setCancelling] = useState<Schemas['MyQuoteRequestItem']>();
  const [error, setError] = useState<unknown>();
  const today = vietnamToday();
  const chips = useRef<HTMLElement>(null);
  // On a phone the chip row scrolls sideways: bring the chosen filter into view.
  useEffect(() => {
    chips.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [status]);

  useEffect(() => {
    if (resource.status !== 'ready') return;
    const previous = previousPageAfterRemoval(page, resource.data.items.length);
    if (previous === undefined) return;
    const next = new URLSearchParams(params);
    next.set('page', String(previous));
    setParams(next);
  }, [page, params, resource, setParams]);

  async function remove(item: Schemas['MyQuoteRequestItem']) {
    if (
      pending ||
      !(await askConfirm({
        message: `Xóa bản nháp “${item.title}”?`,
        confirmLabel: 'Xóa',
        tone: 'danger',
      }))
    )
      return;
    setPending(item.id);
    setError(undefined);
    try {
      await deleteQuoteRequest(item.id);
      reload();
    } catch (caught) {
      setError(caught);
    } finally {
      setPending(undefined);
    }
  }

  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Yêu cầu của tôi"
        actions={<ButtonLink to="/mua-si/yeu-cau/moi">Tạo yêu cầu</ButtonLink>}
      />
      {/* Lọc bằng một hàng chip thay cho ô chọn: một lần chạm, và thấy ngay có những trạng thái nào. */}
      <nav
        ref={chips}
        aria-label="Lọc theo trạng thái"
        className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
      >
        <ul className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
          {[undefined, ...statuses].map((key) => {
            const active = key === status;
            return (
              <li key={key ?? 'all'}>
                <Link
                  to={key ? `?status=${key}` : '?'}
                  aria-current={active ? 'page' : undefined}
                  aria-disabled={pending ? true : undefined}
                  tabIndex={pending ? -1 : undefined}
                  className={cn(
                    'inline-flex min-h-touch items-center whitespace-nowrap rounded-pill border px-4 text-sm font-semibold motion-safe:transition-colors',
                    active
                      ? 'border-brand bg-brand text-paper-light'
                      : 'border-paper-edge bg-paper-light text-ink-muted hover:border-brand hover:text-brand',
                    pending && 'pointer-events-none opacity-60',
                  )}
                >
                  {key ? STATUS.quoteRequest[key].label : 'Tất cả'}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {error != null && <ErrorBanner error={error} />}
      {resource.status === 'loading' && <SkeletonGrid count={4} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          {resource.data.items.length ? (
            <ul className="grid gap-4 lg:grid-cols-2">
              {resource.data.items.map((item) => (
                <Card
                  as="li"
                  key={item.id}
                  className="flex min-w-0 flex-col"
                  accent={
                    nextStep(item, today).tone === 'urgent'
                      ? 'urgent'
                      : statusInfo('quoteRequest', item.status).tone
                  }
                >
                  <CardBody className="flex-1 gap-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      {/* A draft opens where it is edited and posted; a posted request opens SCR-34. */}
                      <Link
                        className="inline-flex min-h-touch min-w-[12rem] flex-1 items-center break-words font-display text-lg font-semibold text-brand-dark hover:text-accent"
                        to={
                          item.status === 'DRAFT'
                            ? `/san-yeu-cau/${item.id}`
                            : `/mua-si/yeu-cau/${item.id}`
                        }
                      >
                        {item.title}
                      </Link>
                      <div className="flex w-full items-center gap-1 sm:w-auto">
                        <RequestStatusFan status={item.status} size="sm" />
                        <StatusBadge kind="quoteRequest" status={item.status} />
                      </div>
                    </div>
                    <p className="text-sm text-ink-muted">
                      {item.category?.name ?? 'Chưa phân loại'}
                      {item.quantity !== undefined
                        ? ` · ${formatThousands(item.quantity)} chiếc`
                        : ''}
                    </p>
                    <div className="grid gap-1 text-sm text-ink-muted sm:grid-cols-2">
                      <span>
                        {item.bidDeadline
                          ? `Hạn nhận ${formatCalendarDate(item.bidDeadline)}`
                          : 'Chưa chọn hạn nhận'}
                      </span>
                      <span>{item.bidCount} báo giá hiệu lực</span>
                      <span>Cập nhật {formatDateTimeVN(item.updatedAt)}</span>
                    </div>
                    {item.cancelReason && (
                      <p className="rounded-control bg-danger-soft p-2 text-sm">
                        {item.cancelledBy === 'ADMIN' ? 'Ban quản lý hủy: ' : 'Lý do hủy: '}
                        {item.cancelReason}
                      </p>
                    )}
                    <NextStepBand step={nextStep(item, today)} />
                    {(item.status === 'SENT' ||
                      item.status === 'DRAFT' ||
                      item.status === 'BIDDING') && (
                      <div className="-mb-1 -ml-2 flex flex-wrap items-center text-sm">
                        {item.status === 'SENT' && (
                          <ButtonLink
                            variant="ghost"
                            size="sm"
                            className="!px-2"
                            to={`/mua-si/yeu-cau/${item.id}/sua`}
                          >
                            Sửa
                          </ButtonLink>
                        )}
                        {item.status === 'DRAFT' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="!px-2 !text-accent hover:!bg-accent/10"
                            disabled={Boolean(pending)}
                            onClick={() => void remove(item)}
                          >
                            Xóa nháp
                          </Button>
                        )}
                        {(item.status === 'SENT' || item.status === 'BIDDING') && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="!px-2 !text-accent hover:!bg-accent/10"
                            disabled={Boolean(pending)}
                            onClick={() => setCancelling(item)}
                          >
                            Hủy yêu cầu
                          </Button>
                        )}
                      </div>
                    )}
                  </CardBody>
                </Card>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={<FoldedFanArt />}
              title={status ? 'Chưa có yêu cầu ở trạng thái này' : 'Bạn chưa có yêu cầu nào'}
              action={<ButtonLink to="/mua-si/yeu-cau/moi">Tạo yêu cầu</ButtonLink>}
            />
          )}
          <Pagination meta={resource.data.meta} />
        </>
      )}
      {cancelling && (
        <CancelRequestDialog
          title={cancelling.title}
          onClose={() => setCancelling(undefined)}
          onConfirm={async (reason) => {
            await cancelQuoteRequest(cancelling.id, reason);
            reload();
          }}
        />
      )}
    </section>
  );
}

const STEP_TONE: Record<NextStep['tone'], string> = {
  urgent: 'border-accent bg-accent/5',
  act: 'border-brand bg-brand-50',
  wait: 'border-paper-edge bg-paper',
  done: 'border-paper-edge bg-paper',
};

/** "Việc tiếp theo": one line on what the buyer does now, with the button for it. */
function NextStepBand({ step }: { step: NextStep }) {
  return (
    <div
      className={cn(
        'mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-control border-l-4 px-3 py-2',
        STEP_TONE[step.tone],
      )}
    >
      <p className="min-w-0 flex-1 basis-56 text-sm">
        <span className="sr-only">Việc tiếp theo: </span>
        {step.tone === 'urgent' && (
          <span aria-hidden="true" className="mr-1 font-semibold text-accent">
            ⏳
          </span>
        )}
        {step.text}
      </p>
      {step.cta && (
        <ButtonLink
          to={step.cta.to}
          size="sm"
          variant={step.tone === 'urgent' || step.tone === 'act' ? 'primary' : 'secondary'}
        >
          {step.cta.label}
        </ButtonLink>
      )}
    </div>
  );
}
