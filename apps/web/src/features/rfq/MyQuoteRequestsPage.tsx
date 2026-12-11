import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import { formatCalendarDate, formatDateTimeVN, formatThousands } from '../../shared/lib/format';
import {
  Button,
  ButtonLink,
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  FormField,
  PageHeader,
  Pagination,
  Select,
  SkeletonGrid,
  STATUS,
  StatusBadge,
  parsePageParam,
  useConfirm,
} from '../../shared/ui';
import { cancelQuoteRequest, deleteQuoteRequest, listMyQuoteRequests } from './api';
import { FoldedFanArt } from './visual/EmptyArt';
import { RequestStatusFan } from './visual/RequestStatusFan';
import { CancelRequestDialog } from './CancelRequestDialog';
import { previousPageAfterRemoval } from './requestForm';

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
      <FormField label="Trạng thái" className="max-w-xs">
        <Select
          value={status ?? ''}
          disabled={Boolean(pending)}
          onChange={(event) => {
            const next = new URLSearchParams();
            if (event.target.value) next.set('status', event.target.value);
            setParams(next);
          }}
        >
          <option value="">Tất cả</option>
          {statuses.map((key) => (
            <option key={key} value={key}>
              {STATUS.quoteRequest[key].label}
            </option>
          ))}
        </Select>
      </FormField>
      {error != null && <ErrorBanner error={error} />}
      {resource.status === 'loading' && <SkeletonGrid count={4} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          {resource.data.items.length ? (
            <ul className="grid gap-4 lg:grid-cols-2">
              {resource.data.items.map((item) => (
                <Card as="li" key={item.id} className="min-w-0">
                  <CardBody className="gap-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      {/* A draft opens where it is edited and posted; a posted request opens SCR-34. */}
                      <Link
                        className="order-1 inline-flex min-h-touch min-w-0 flex-1 items-center break-words font-display text-lg font-semibold text-brand-dark hover:text-accent"
                        to={
                          item.status === 'DRAFT'
                            ? `/san-yeu-cau/${item.id}`
                            : `/mua-si/yeu-cau/${item.id}`
                        }
                      >
                        {item.title}
                      </Link>
                      <div className="order-2 flex w-full items-center gap-1 sm:order-none sm:w-auto">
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
                    <div className="flex flex-wrap gap-2">
                      {(item.status === 'DRAFT' || item.status === 'SENT') && (
                        <ButtonLink variant="secondary" to={`/mua-si/yeu-cau/${item.id}/sua`}>
                          Sửa
                        </ButtonLink>
                      )}
                      {item.status === 'DRAFT' && (
                        <Button
                          variant="danger"
                          disabled={Boolean(pending)}
                          onClick={() => void remove(item)}
                        >
                          Xóa
                        </Button>
                      )}
                      {(item.status === 'SENT' || item.status === 'BIDDING') && (
                        <Button
                          variant="danger"
                          disabled={Boolean(pending)}
                          onClick={() => setCancelling(item)}
                        >
                          Hủy
                        </Button>
                      )}
                    </div>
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
