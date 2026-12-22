import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import { formatCalendarDate, formatThousands, formatVnd } from '../../shared/lib/format';
import {
  Button,
  Card,
  CardBody,
  ErrorBanner,
  FormField,
  PageHeader,
  SkeletonGrid,
  StatusBadge,
  statusInfo,
  useConfirm,
} from '../../shared/ui';
import { StatusHistoryList } from './StatusHistoryList';
import {
  adminCancelQuoteRequest,
  adminGetClosedRequestBids,
  adminListBidMessages,
  getQuoteRequest,
  getQuoteRequestHistory,
} from './api';

/** Workshop of each closed bid and allotment, to name them in the status history. */
function closedNames(closed?: Schemas['AdminClosedRequest']) {
  const names = new Map<string, string>();
  for (const item of [...(closed?.bids ?? []), ...(closed?.allotments ?? [])]) {
    if (item.artisan?.name) names.set(item.id, item.artisan.name);
  }
  return names;
}

const closedStatuses: Schemas['QuoteRequestStatus'][] = [
  'ACCEPTED',
  'IN_PRODUCTION',
  'DELIVERED',
  'CANCELLED',
  'EXPIRED',
];

export default function AdminRequestDetailPage() {
  const { requestId = '' } = useParams();
  const load = useCallback(
    async (signal: AbortSignal) => {
      const request = await getQuoteRequest(requestId, signal);
      const historyPromise = getQuoteRequestHistory(requestId, signal);
      if (closedStatuses.includes(request.status)) {
        const [closed, history] = await Promise.all([
          adminGetClosedRequestBids(requestId, signal),
          historyPromise,
        ]);
        return { request, closed, history };
      }
      return { request, history: await historyPromise };
    },
    [requestId],
  );
  const { resource, reload } = useLoad(load);
  const askConfirm = useConfirm();
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  const [messages, setMessages] = useState<Record<string, Schemas['MessagePage']>>({});
  const [messageErrors, setMessageErrors] = useState<Record<string, unknown>>({});

  async function cancel() {
    if (pending || reason.trim().length < 10) return;
    // Cancelling hides the request from the floor for good: ask first, like every other destructive action.
    if (
      !(await askConfirm({
        message:
          'Hủy yêu cầu này vì vi phạm? Buyer và các xưởng đã báo giá sẽ nhận thông báo kèm lý do.',
        confirmLabel: 'Hủy yêu cầu',
        tone: 'danger',
      }))
    )
      return;
    setPending(true);
    setError(undefined);
    try {
      await adminCancelQuoteRequest(requestId, reason.trim());
      reload();
    } catch (caught) {
      setError(caught);
    } finally {
      setPending(false);
    }
  }

  async function showMessages(bidId: string) {
    setMessageErrors((current) => ({ ...current, [bidId]: undefined }));
    try {
      const result = await adminListBidMessages(bidId);
      setMessages((current) => ({ ...current, [bidId]: result }));
    } catch (caught) {
      setMessageErrors((current) => ({ ...current, [bidId]: caught }));
    }
  }

  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Chi tiết yêu cầu (Admin)"
        actions={
          <Link
            className="inline-flex min-h-touch items-center text-brand hover:underline"
            to="/quan-tri/dieu-phoi"
          >
            Về bảng điều phối
          </Link>
        }
      />
      {resource.status === 'loading' && <SkeletonGrid count={3} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          <Card>
            <CardBody className="gap-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">{resource.data.request.title}</h2>
                  <p className="text-sm text-ink-muted">Buyer: {resource.data.request.buyerName}</p>
                </div>
                <StatusBadge kind="quoteRequest" status={resource.data.request.status} />
              </div>
              <p className="whitespace-pre-wrap text-sm">{resource.data.request.description}</p>
              <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-ink-muted">Số lượng</dt>
                  <dd>
                    {resource.data.request.quantity
                      ? formatThousands(resource.data.request.quantity)
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Số báo giá</dt>
                  <dd>{resource.data.request.bidCount}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Hạn báo giá</dt>
                  <dd>
                    {resource.data.request.bidDeadline
                      ? formatCalendarDate(resource.data.request.bidDeadline)
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Hạn giao</dt>
                  <dd>
                    {resource.data.request.deliveryDeadline
                      ? formatCalendarDate(resource.data.request.deliveryDeadline)
                      : '—'}
                  </dd>
                </div>
              </dl>
              {resource.data.request.attachments?.length ? (
                <ul className="flex flex-wrap gap-3">
                  {resource.data.request.attachments.map((file) => (
                    <li key={file.id}>
                      <a
                        className="text-brand underline"
                        href={file.url ?? file.image?.urls.thumb}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {file.originalName}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </CardBody>
          </Card>
          {error != null && <ErrorBanner error={error} />}
          {(resource.data.request.status === 'SENT' ||
            resource.data.request.status === 'BIDDING') && (
            <Card>
              <CardBody className="gap-3">
                <h2 className="font-semibold">Hủy yêu cầu vi phạm</h2>
                <p className="text-sm text-ink-muted">
                  Yêu cầu sẽ bị ẩn khỏi sàn. Buyer và các Artisan đã báo giá sẽ nhận thông báo kèm
                  lý do.
                </p>
                <FormField label="Lý do hủy" hint="Tối thiểu 10 ký tự">
                  <textarea
                    className="min-h-28 w-full rounded-control border border-line p-3"
                    maxLength={500}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </FormField>
                <div>
                  <Button disabled={pending || reason.trim().length < 10} onClick={cancel}>
                    {pending ? 'Đang hủy…' : 'Hủy yêu cầu vi phạm'}
                  </Button>
                </div>
              </CardBody>
            </Card>
          )}
          {resource.data.closed && (
            <Card>
              <CardBody className="gap-4">
                <h2 className="text-lg font-semibold">Báo giá và phần việc đã đóng</h2>
                <p className="text-sm text-ink-muted">
                  Lượt xem được ghi vào audit log. Nội dung chỉ đọc.
                </p>
                {resource.data.closed.bids.map((bid) => (
                  <article key={bid.id} className="grid gap-3 border-t border-line pt-4">
                    <div className="flex flex-wrap justify-between gap-2">
                      <div>
                        <h3 className="font-semibold">
                          {bid.artisan?.name ?? 'Hộ nghệ nhân'} ·{' '}
                          {statusInfo('bid', bid.status).label}
                        </h3>
                        <p className="text-sm text-ink-muted">{bid.versions.length} phiên bản</p>
                      </div>
                      <Button variant="secondary" onClick={() => showMessages(bid.id)}>
                        Xem kênh bàn bạc
                      </Button>
                    </div>
                    {bid.versions.map((version) => (
                      <p key={version.versionNo} className="text-sm">
                        Phiên bản {version.versionNo}: {formatVnd(version.unitPrice)} ×{' '}
                        {formatThousands(version.quantity)} · tổng {formatVnd(version.totalAmount)}{' '}
                        · giao {formatCalendarDate(version.completionDate)}
                      </p>
                    ))}
                    {messageErrors[bid.id] != null && <ErrorBanner error={messageErrors[bid.id]} />}
                    {messages[bid.id] && (
                      <div className="grid gap-2 rounded-card bg-paper p-3">
                        {messages[bid.id]?.items.map((message) => (
                          <p key={message.id} className="text-sm">
                            <strong>{message.sender.displayName}:</strong> {message.content}
                          </p>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
                {resource.data.closed.allotments.map((allotment) => (
                  <p key={allotment.id} className="border-t border-line pt-3 text-sm">
                    Phần việc {allotment.artisan?.name}: {formatThousands(allotment.quantity)} chiếc
                    · {statusInfo('allotment', allotment.status).label} ·{' '}
                    {allotment.progressPercent}%
                  </p>
                ))}
              </CardBody>
            </Card>
          )}
          <Card>
            <CardBody className="gap-3">
              <h2 className="text-lg font-semibold">Lịch sử trạng thái</h2>
              <StatusHistoryList
                items={resource.data.history.items}
                names={closedNames(resource.data.closed)}
              />
            </CardBody>
          </Card>
        </>
      )}
    </section>
  );
}
