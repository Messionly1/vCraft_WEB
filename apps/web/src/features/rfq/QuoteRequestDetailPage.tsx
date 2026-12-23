import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ApiError, fetchProtectedBlob, type Schemas } from '../../shared/api/client';
import { usePageTitle } from '../../shared/lib/pageTitle';
import { useLoad } from '../../shared/api/useLoad';
import { useLiveNews } from '../../shared/api/useLiveNews';
import { useAuth } from '../../shared/auth/AuthProvider';
import { formatCalendarDate, formatThousands, formatVnd } from '../../shared/lib/format';
import {
  Button,
  ButtonLink,
  Card,
  ErrorBanner,
  ImageFrame,
  LiveBadge,
  PageHeader,
  SkeletonText,
  StatusBadge,
  useConfirm,
} from '../../shared/ui';
import { isNetworkError } from '../../shared/ui/ErrorBanner';
import { cancelQuoteRequest, deleteQuoteRequest, getQuoteRequest } from './api';
import { CancelRequestDialog } from './CancelRequestDialog';
import { ownBidChange, requestStatusChange } from './liveChanges';
import { IncenseCountdown } from './visual/IncenseCountdown';
import { RequestStatusFan } from './visual/RequestStatusFan';
import { SealedEnvelopes } from './visual/SealedEnvelopes';

function ProtectedPdf({ file }: { file: Schemas['FileRef'] }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>();

  async function download() {
    if (!file.url || loading) return;
    const controller = new AbortController();
    setLoading(true);
    setError(undefined);
    try {
      const blob = await fetchProtectedBlob(file.url, controller.signal);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.originalName;
      link.click();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setError(caught);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-2 p-4 text-sm">
      <span className="break-all font-medium">{file.originalName}</span>
      {file.url && (
        <Button variant="secondary" loading={loading} onClick={() => void download()}>
          Tải PDF
        </Button>
      )}
      {error != null && <ErrorBanner error={error} />}
    </div>
  );
}

function RequestDetail({
  request,
  reload,
}: {
  request: Schemas['QuoteRequestDetail'];
  reload(): void;
}) {
  const askConfirm = useConfirm();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const [error, setError] = useState<unknown>();

  async function remove() {
    if (
      pending ||
      !(await askConfirm({
        message: `Xóa bản nháp “${request.title}”?`,
        confirmLabel: 'Xóa',
        tone: 'danger',
      }))
    )
      return;
    setPending(true);
    setError(undefined);
    try {
      await deleteQuoteRequest(request.id);
      navigate('/mua-si/yeu-cau');
    } catch (caught) {
      setError(caught);
    } finally {
      setPending(false);
    }
  }

  const can = (action: Schemas['QuoteRequestDetail']['allowedActions'][number]) =>
    request.allowedActions.includes(action);
  return (
    <>
      {error != null && <ErrorBanner error={error} />}
      <Card padded className="grid gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-ink-muted">{request.category?.name ?? 'Chưa phân loại'}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {request.isAcceptingBids && <LiveBadge />}
            <StatusBadge kind="quoteRequest" status={request.status} />
          </div>
        </div>
        <div className="grid items-center gap-5 rounded-card border border-paper-edge bg-paper-light p-4 sm:grid-cols-[minmax(0,18rem)_1fr]">
          <RequestStatusFan status={request.status} />
          <div className="grid gap-3">
            {request.bidDeadline && request.isAcceptingBids && (
              <div className="grid gap-2">
                <p className="text-sm text-ink-muted">Thời gian còn nhận báo giá</p>
                <IncenseCountdown
                  bidDeadline={request.bidDeadline}
                  postedAt={request.postedAt}
                  className="pl-4"
                />
              </div>
            )}
            <SealedEnvelopes count={request.bidCount} />
          </div>
        </div>
        <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {request.quantity !== undefined && (
            <div>
              <dt className="text-ink-muted">Số lượng</dt>
              <dd className="font-semibold">{formatThousands(request.quantity)} chiếc</dd>
            </div>
          )}
          {request.bidDeadline && (
            <div>
              <dt className="text-ink-muted">Hạn nhận báo giá</dt>
              <dd className="font-semibold">{formatCalendarDate(request.bidDeadline)}</dd>
            </div>
          )}
          {request.deliveryDeadline && (
            <div>
              <dt className="text-ink-muted">Hạn giao</dt>
              <dd className="font-semibold">{formatCalendarDate(request.deliveryDeadline)}</dd>
            </div>
          )}
        </dl>
        {request.description ? (
          <div>
            <h2 className="mb-2 font-semibold">Mô tả</h2>
            <p className="whitespace-pre-wrap break-words text-ink-muted">{request.description}</p>
          </div>
        ) : request.viewerClass === 'V8' ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-dashed border-brand-300 bg-brand-50 p-4">
            <p className="min-w-0 text-sm text-brand-800">
              <span className="block font-semibold">
                Mô tả và hạn giao chỉ hiện với thành viên.
              </span>
              Đăng nhập để đọc đầy đủ yêu cầu.
            </p>
            <ButtonLink
              to={`/dang-nhap?returnTo=${encodeURIComponent(`/san-yeu-cau/${request.id}`)}`}
              size="sm"
            >
              Đăng nhập
            </ButtonLink>
          </div>
        ) : null}
        {request.stages?.length ? (
          <p className="text-sm">
            <span className="font-semibold">Công đoạn:</span>{' '}
            {request.stages.map(({ name }) => name).join(', ')}
          </p>
        ) : null}
        {request.referenceProduct && (
          <p className="text-sm">
            <span className="font-semibold">Sản phẩm mẫu:</span> {request.referenceProduct.name}
          </p>
        )}
        {request.buyerName && (
          <p className="text-sm">
            <span className="font-semibold">Buyer:</span> {request.buyerName}
          </p>
        )}
        {request.budget !== undefined && (
          <p className="text-sm">
            <span className="font-semibold">Ngân sách dự kiến:</span> {formatVnd(request.budget)}
          </p>
        )}
        {request.isMatch && (
          <p className="rounded-control bg-success-soft p-3 text-sm font-semibold text-success">
            Yêu cầu này phù hợp với xưởng của bạn.
          </p>
        )}
        {request.cancelReason && (
          <p className="rounded-control bg-danger-soft p-3 text-sm">
            <span className="font-semibold">Lý do hủy:</span> {request.cancelReason}
          </p>
        )}
        {request.allotmentCount !== undefined && (
          <p className="font-semibold">Đã chia cho {request.allotmentCount} hộ</p>
        )}
        {request.attachments?.length ? (
          <div>
            <h2 className="mb-3 font-semibold">Tệp đính kèm</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {request.attachments.map((file) => (
                <li
                  key={file.id}
                  className="overflow-hidden rounded-control border border-paper-edge"
                >
                  {file.image ? (
                    <ImageFrame image={file.image} alt={file.originalName} ratio="4/3" />
                  ) : (
                    <ProtectedPdf file={file} />
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {can('SUBMIT_BID') && (
            <ButtonLink to={`/san-yeu-cau/${request.id}/bao-gia`}>Gửi báo giá</ButtonLink>
          )}
          {can('REVISE_BID') && request.myBid && (
            <ButtonLink to={`/xuong/bao-gia/${request.myBid.id}/sua`}>Sửa báo giá</ButtonLink>
          )}
          {can('EDIT') && (
            <ButtonLink variant="secondary" to={`/mua-si/yeu-cau/${request.id}/sua`}>
              Sửa yêu cầu
            </ButtonLink>
          )}
          {can('CANCEL') && (
            <Button variant="danger" disabled={pending} onClick={() => setShowCancel(true)}>
              Hủy yêu cầu
            </Button>
          )}
          {can('DELETE') && (
            <Button variant="danger" disabled={pending} onClick={() => void remove()}>
              Xóa bản nháp
            </Button>
          )}
          {user?.role === 'BUYER' && request.viewerClass === 'V1' && request.status !== 'DRAFT' && (
            <ButtonLink to={`/mua-si/yeu-cau/${request.id}`}>Quản lý yêu cầu</ButtonLink>
          )}
          {user?.role === 'BUYER' && request.viewerClass === 'V1' && (
            <ButtonLink variant="ghost" to="/mua-si/yeu-cau">
              Yêu cầu của tôi
            </ButtonLink>
          )}
        </div>
      </Card>
      {showCancel && (
        <CancelRequestDialog
          title={request.title}
          onClose={() => setShowCancel(false)}
          onConfirm={async (reason) => {
            await cancelQuoteRequest(request.id, reason);
            reload();
          }}
        />
      )}
    </>
  );
}

function detailNews(
  before: Schemas['QuoteRequestDetail'],
  after: Schemas['QuoteRequestDetail'],
): string[] {
  const more = after.bidCount - before.bidCount;
  return [
    ...requestStatusChange(before.status, after.status),
    ...(more > 0 ? [`Có thêm ${more} báo giá kín vừa được gửi`] : []),
    ...(before.myBid && after.myBid ? ownBidChange(before.myBid.status, after.myBid.status) : []),
  ];
}

export default function QuoteRequestDetailPage() {
  const { requestId = '' } = useParams();
  // What a request shows depends on who reads it (SRS §6.2): on a fresh page load the session
  // comes back after this first read, so read again once the viewer is known.
  const viewerId = useAuth().user?.id;
  const load = useCallback(
    (signal: AbortSignal) => getQuoteRequest(requestId, signal),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- viewerId only triggers the reload
    [requestId, viewerId],
  );
  // Sealed-bid count, status and the workshop's own bid refresh without reloading the page.
  const { resource, reload } = useLoad(load, { liveMs: 10_000 });
  usePageTitle(resource.status === 'ready' ? resource.data.title : undefined);
  useLiveNews(resource.status === 'ready' ? resource.data : undefined, detailNews);
  const notFound =
    resource.status === 'error' &&
    resource.error instanceof ApiError &&
    resource.error.status === 404;
  const canRetry =
    resource.status === 'error' &&
    (isNetworkError(resource.error) ||
      !(resource.error instanceof ApiError) ||
      resource.error.status >= 500);
  return (
    <section className="mx-auto grid w-full max-w-5xl min-w-0 gap-4 px-4 py-6 sm:px-6 sm:py-8">
      <ButtonLink
        variant="secondary"
        className="w-fit"
        to="/san-yeu-cau"
        icon={<span aria-hidden="true">←</span>}
      >
        Sàn yêu cầu
      </ButtonLink>
      <PageHeader
        eyebrow="Yêu cầu đặt làm sỉ"
        title={resource.status === 'ready' ? resource.data.title : 'Chi tiết yêu cầu'}
      />
      {resource.status === 'loading' && <SkeletonText lines={8} />}
      {resource.status === 'error' && (
        <ErrorBanner
          error={resource.error}
          onRetry={canRetry ? reload : undefined}
          action={notFound ? <ButtonLink to="/san-yeu-cau">Về Sàn yêu cầu</ButtonLink> : undefined}
        />
      )}
      {resource.status === 'ready' && <RequestDetail request={resource.data} reload={reload} />}
    </section>
  );
}
