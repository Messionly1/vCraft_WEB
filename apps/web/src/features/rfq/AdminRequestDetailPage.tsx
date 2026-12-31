import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import { useAuth } from '../../shared/auth/AuthProvider';
import { formatCalendarDate, formatThousands, formatVnd } from '../../shared/lib/format';
import {
  Button,
  Card,
  CardBody,
  ErrorBanner,
  FormField,
  ImageFrame,
  Lightbox,
  PageHeader,
  SkeletonGrid,
  StatusBadge,
  statusInfo,
  Textarea,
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

function MessageImages({ images }: { images: Schemas['ImageRef'][] }) {
  const [index, setIndex] = useState<number | null>(null);
  const label = 'Ảnh trong tin nhắn';
  const items = images.map((image) => ({ image, alt: image.alt?.trim() || label }));

  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {items.map(({ image, alt }, position) => (
          <li key={image.id}>
            <button
              type="button"
              aria-label="Mở ảnh lớn"
              className="block w-24 overflow-hidden rounded-control focus-visible:shadow-focus"
              onClick={() => setIndex(position)}
            >
              <ImageFrame image={image} ratio="1/1" alt={alt} />
            </button>
          </li>
        ))}
      </ul>
      <Lightbox items={items} index={index} onIndexChange={setIndex} label={label} />
    </>
  );
}

export default function AdminRequestDetailPage() {
  const { requestId = '' } = useParams();
  const { user } = useAuth();
  return <AdminRequestDetail key={`${user?.id}:${requestId}`} requestId={requestId} />;
}

function AdminRequestDetail({ requestId }: { requestId: string }) {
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
        breadcrumbs={[{ label: 'Bảng điều phối đơn', to: '/quan-tri/dieu-phoi' }]}
        title={resource.status === 'ready' ? resource.data.request.title : 'Chi tiết yêu cầu'}
        description={
          resource.status === 'ready' && resource.data.request.buyerName
            ? `Người mua: ${resource.data.request.buyerName}`
            : undefined
        }
      />
      {resource.status === 'loading' && <SkeletonGrid count={3} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          <Card>
            <CardBody className="gap-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-display text-xl font-bold">Thông tin yêu cầu</h2>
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
                          <div key={message.id} className="grid gap-2 text-sm">
                            <p>
                              <strong>{message.sender.displayName}:</strong> {message.content}
                            </p>
                            {message.images.length > 0 && <MessageImages images={message.images} />}
                          </div>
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
                collapseAfter={8}
              />
            </CardBody>
          </Card>
          {(resource.data.request.status === 'SENT' ||
            resource.data.request.status === 'BIDDING') && (
            // Destructive and rare: kept last and folded, so it is never the first thing an admin sees.
            <details className="group rounded-card border border-danger/40 bg-danger-soft/40">
              <summary className="flex min-h-touch cursor-pointer items-center px-5 font-semibold text-danger">
                Hủy yêu cầu vi phạm…
              </summary>
              <div className="grid gap-3 px-5 pb-5">
                <p className="text-sm text-ink-muted">
                  Yêu cầu sẽ bị ẩn khỏi sàn. Buyer và các Artisan đã báo giá sẽ nhận thông báo kèm
                  lý do.
                </p>
                <FormField label="Lý do hủy" hint="Tối thiểu 10 ký tự">
                  <Textarea
                    className="min-h-28"
                    maxLength={500}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </FormField>
                {error != null && <ErrorBanner error={error} />}
                <div>
                  <Button
                    variant="danger"
                    disabled={pending || reason.trim().length < 10}
                    onClick={cancel}
                  >
                    {pending ? 'Đang hủy…' : 'Hủy yêu cầu vi phạm'}
                  </Button>
                </div>
              </div>
            </details>
          )}
        </>
      )}
    </section>
  );
}
