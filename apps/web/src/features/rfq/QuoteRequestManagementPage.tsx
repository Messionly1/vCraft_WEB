import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useParams } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import { useLiveNews } from '../../shared/api/useLiveNews';
import {
  formatCalendarDate,
  formatDateTimeVN,
  formatThousands,
  formatVnd,
} from '../../shared/lib/format';
import {
  Button,
  Card,
  ErrorBanner,
  LiveBadge,
  PageHeader,
  SkeletonText,
  StatusBadge,
  useConfirm,
} from '../../shared/ui';
import {
  acceptBids,
  confirmAllotmentDelivery,
  getQuoteRequest,
  getQuoteRequestHistory,
  listRequestAllotments,
  listRequestBids,
} from './api';
import { StatusHistoryList } from './StatusHistoryList';
import { bidHighlights } from './bidHighlights';
import { celebrate } from '../../shared/ui/celebrate';
import { stampSeal } from '../../shared/ui/stampSeal';
import { IncenseCountdown } from './visual/IncenseCountdown';
import { RequestStatusFan } from './visual/RequestStatusFan';
import { BidFan } from './visual/BidFan';
import { Envelope } from './visual/SealedEnvelopes';
import { useUnsealed } from './visual/useUnsealed';
import { AllotmentFanProgress } from './visual/AllotmentFanProgress';
import { ActionLink } from '../../shared/ui/ActionLink';
import { allotmentChanges, bidChanges, requestStatusChange } from './liveChanges';

type ManagementData = {
  request: Schemas['QuoteRequestDetail'];
  bids: Schemas['BidCompareRow'][];
  allotments: Schemas['Allotment'][];
  history: Schemas['StatusHistoryItem'][];
};

const LIVE_MS = 8000;

function liveNews(before: ManagementData, after: ManagementData): string[] {
  return [
    ...requestStatusChange(before.request.status, after.request.status),
    ...bidChanges(before.bids, after.bids),
    ...allotmentChanges(before.allotments, after.allotments),
  ];
}

function BidMarks({ marks }: { marks?: string[] }) {
  if (!marks?.length) return null;
  return (
    <span className="mt-1 flex flex-wrap gap-1">
      {marks.map((mark) => (
        <span
          key={mark}
          className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning"
        >
          {mark}
        </span>
      ))}
    </span>
  );
}

export default function QuoteRequestManagementPage() {
  const { requestId = '' } = useParams();
  const askConfirm = useConfirm();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [sort, setSort] = useState<
    'first_submitted' | 'unit_price' | 'completion_date' | 'total_amount'
  >('first_submitted');
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState<unknown>();
  const load = useCallback(
    async (signal: AbortSignal): Promise<ManagementData> => {
      const [request, result, allotments, history] = await Promise.all([
        getQuoteRequest(requestId, signal),
        listRequestBids(requestId, signal, sort),
        listRequestAllotments(requestId, signal),
        getQuoteRequestHistory(requestId, signal),
      ]);
      return { request, bids: result.items, allotments: allotments.items, history: history.items };
    },
    [requestId, sort],
  );
  // Bids, allotments and status arrive without reloading the page (criterion 4: AJAX, no reload).
  const { resource, reload } = useLoad(load, { liveMs: LIVE_MS });
  useLiveNews(resource.status === 'ready' ? resource.data : undefined, liveNews);
  const unsealed = useUnsealed(resource.status === 'ready' ? resource.data.bids : undefined);
  const selected = useMemo(() => {
    if (resource.status !== 'ready') return [];
    return resource.data.bids.filter(
      (bid) => selectedIds.has(bid.id) && bid.status === 'SUBMITTED',
    );
  }, [resource, selectedIds]);
  // Bids and allotments in the history are named after their workshop.
  const names = useMemo(() => {
    const map = new Map<string, string>();
    if (resource.status !== 'ready') return map;
    for (const bid of resource.data.bids) map.set(bid.id, bid.artisan.name);
    for (const allotment of resource.data.allotments)
      if (allotment.artisan?.name) map.set(allotment.id, allotment.artisan.name);
    return map;
  }, [resource]);
  const request = resource.status === 'ready' ? resource.data.request : undefined;
  // SENT/BIDDING: the buyer is still choosing. After that the bids are only there to look back at.
  const choosing = request?.status === 'BIDDING';
  const open = request ? ['SENT', 'BIDDING'].includes(request.status) : true;
  const highlights = useMemo(
    () =>
      resource.status === 'ready' && choosing
        ? bidHighlights(resource.data.bids)
        : new Map<string, string[]>(),
    [resource, choosing],
  );
  const totalQuantity = selected.reduce((sum, bid) => sum + bid.quantity, 0);
  const totalAmount = selected.reduce((sum, bid) => sum + bid.totalAmount, 0);

  async function confirmAcceptance() {
    if (resource.status !== 'ready' || pending || selected.length === 0) return;
    const request = resource.data.request;
    const needed = request.quantity ?? 0;
    const over = Math.max(0, totalQuantity - needed);
    const confirmation =
      over > 0
        ? `Tổng số lượng vượt ${formatThousands(over)} chiếc. Bạn vẫn muốn chốt các báo giá đã chọn?`
        : `Chốt ${selected.length} báo giá với tổng ${formatThousands(totalQuantity)} chiếc?`;
    if (!(await askConfirm({ message: confirmation, confirmLabel: 'Chốt báo giá' }))) return;
    setPending(true);
    setActionError(undefined);
    try {
      await acceptBids(request.id, {
        selections: selected.map(({ id, currentVersion }) => ({
          bidId: id,
          seenVersion: currentVersion,
        })),
      });
      setSelectedIds(new Set());
      stampSeal('Đã chốt');
      celebrate();
      reload();
    } catch (error) {
      setActionError(error);
      reload();
    } finally {
      setPending(false);
    }
  }

  async function confirmDelivery(allotment: Schemas['Allotment']) {
    if (pending || allotment.status !== 'HANDED_OVER') return;
    if (
      !(await askConfirm({
        message: `Xác nhận đã nhận ${formatThousands(allotment.quantity)} chiếc từ xưởng ${allotment.artisan?.name ?? ''}?`,
        confirmLabel: 'Đã nhận hàng',
      }))
    )
      return;
    setPending(true);
    setActionError(undefined);
    try {
      await confirmAllotmentDelivery(allotment.id);
      reload();
    } catch (error) {
      setActionError(error);
      reload();
    } finally {
      setPending(false);
    }
  }

  function toggle(bid: Schemas['BidCompareRow']) {
    if (bid.status !== 'SUBMITTED') return;
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(bid.id)) next.delete(bid.id);
      else next.add(bid.id);
      return next;
    });
  }

  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-4 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        breadcrumbs={[{ label: 'Yêu cầu của tôi', to: '/mua-si/yeu-cau' }]}
        title={request?.title ?? 'Quản lý yêu cầu'}
        description={request?.category?.name}
        actions={
          <ActionLink to={`/san-yeu-cau/${requestId}`}>
            {open ? 'Xem trên sàn, sửa hoặc hủy' : 'Xem trên sàn'}
          </ActionLink>
        }
      />
      {resource.status === 'loading' && <SkeletonText lines={8} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          {actionError != null && <ErrorBanner error={actionError} onRetry={reload} />}
          <Card padded className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-ink">Tình trạng yêu cầu</h2>
              <div className="flex flex-wrap items-center gap-2">
                {!['DELIVERED', 'CANCELLED', 'EXPIRED'].includes(resource.data.request.status) && (
                  <LiveBadge />
                )}
                <StatusBadge kind="quoteRequest" status={resource.data.request.status} />
              </div>
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-ink-muted">Số lượng yêu cầu</dt>
                <dd className="font-semibold">
                  {formatThousands(resource.data.request.quantity ?? 0)} chiếc
                </dd>
              </div>
              {open && resource.data.request.bidDeadline && (
                <div>
                  <dt className="text-ink-muted">Hạn nhận báo giá</dt>
                  <dd className="font-semibold">
                    {formatCalendarDate(resource.data.request.bidDeadline)}
                  </dd>
                </div>
              )}
              {!open && resource.data.request.deliveryDeadline && (
                <div>
                  <dt className="text-ink-muted">Hạn giao hàng</dt>
                  <dd className="font-semibold">
                    {formatCalendarDate(resource.data.request.deliveryDeadline)}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-ink-muted">{open ? 'Báo giá hiện có' : 'Báo giá đã nhận'}</dt>
                <dd className="font-semibold">{resource.data.bids.length}</dd>
              </div>
            </dl>
            <div className="grid items-center gap-5 rounded-card border border-paper-edge bg-paper-light p-4 sm:grid-cols-[minmax(0,18rem)_1fr]">
              <RequestStatusFan status={resource.data.request.status} />
              {resource.data.request.bidDeadline && resource.data.request.isAcceptingBids ? (
                <div className="grid gap-2">
                  <p className="text-sm text-ink-muted">Thời gian còn nhận báo giá</p>
                  <IncenseCountdown
                    bidDeadline={resource.data.request.bidDeadline}
                    postedAt={resource.data.request.postedAt}
                    className="pl-4"
                  />
                </div>
              ) : (
                <span />
              )}
            </div>
          </Card>

          {resource.data.allotments.length > 0 && (
            <Card padded className="grid gap-4">
              <h2 className="font-display text-xl font-bold">Phần việc đã giao</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {resource.data.allotments.map((allotment) => (
                  <li
                    key={allotment.id}
                    className="grid gap-3 rounded-control border border-paper-edge p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{allotment.artisan?.name}</p>
                        <p className="text-sm text-ink-muted">
                          {formatThousands(allotment.quantity)} chiếc ·{' '}
                          {formatVnd(allotment.unitPrice)}/chiếc
                        </p>
                      </div>
                      <StatusBadge kind="allotment" status={allotment.status} />
                    </div>
                    <AllotmentFanProgress
                      percent={allotment.progressPercent}
                      isOverdue={allotment.isOverdue}
                      compact
                    />
                    <p className="text-sm text-ink-muted">
                      Hoàn thành cam kết {formatCalendarDate(allotment.committedDate)}
                    </p>
                    {allotment.batches.length > 0 && (
                      <ul className="grid gap-1 text-sm">
                        {allotment.batches.map((batch) => (
                          <li key={batch.id}>
                            <Link
                              className="inline-flex min-h-touch items-center text-brand underline"
                              to={batch.publicUrl}
                            >
                              Lô {batch.code} · {batch.productName}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                    {allotment.progressUpdates.length > 0 && (
                      <div className="grid gap-1 text-sm text-ink-muted">
                        <p className="font-semibold text-ink">Lịch sử tiến độ</p>
                        <ol className="grid gap-1">
                          {allotment.progressUpdates.map((update) => (
                            <li key={update.id}>
                              {formatDateTimeVN(update.createdAt)} · {update.percent}%
                              {update.note ? ` · ${update.note}` : ''}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                    {allotment.status === 'HANDED_OVER' && (
                      <Button loading={pending} onClick={() => void confirmDelivery(allotment)}>
                        Xác nhận đã nhận hàng
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card padded className="grid gap-4">
            <div>
              <h2 className="font-display text-xl font-bold">
                {open ? 'So sánh báo giá' : 'Các báo giá đã nhận'}
              </h2>
              <p className="text-sm text-ink-muted">
                {open
                  ? 'Báo giá rút hoặc không còn hiệu lực không thể chọn. Số phiên bản được gửi lại khi chốt.'
                  : ['EXPIRED', 'CANCELLED'].includes(resource.data.request.status)
                    ? 'Yêu cầu đã đóng, không có báo giá nào được chọn. Bảng dưới chỉ để xem lại.'
                    : 'Yêu cầu đã qua bước chọn báo giá. Bảng dưới để xem lại; báo giá được chọn đã thành phần việc ở trên.'}
              </p>
            </div>
            {open && resource.data.bids.length > 1 && (
              <label className="grid max-w-xs gap-1 text-sm font-semibold">
                Sắp xếp báo giá
                <select
                  className="min-h-touch rounded-control border border-paper-edge bg-paper-light px-3"
                  value={sort}
                  onChange={(event) => setSort(event.target.value as typeof sort)}
                >
                  <option value="first_submitted">Thời điểm gửi</option>
                  <option value="unit_price">Đơn giá</option>
                  <option value="completion_date">Ngày hoàn thành</option>
                  <option value="total_amount">Thành tiền</option>
                </select>
              </label>
            )}
            {open && unsealed.size > 0 && (
              <p
                className="flex items-center gap-2 text-sm font-semibold text-accent-dark"
                role="status"
              >
                <Envelope className="h-5 w-7" broken />
                Đã mở niêm phong {unsealed.size} báo giá mới. Chỉ bạn và hộ gửi báo giá xem được nội
                dung.
              </p>
            )}
            {resource.data.bids.length === 0 ? (
              <p className="rounded-control bg-paper-muted p-4 text-sm text-ink-muted">
                Chưa có báo giá nào.
              </p>
            ) : (
              <>
                <BidFan
                  bids={resource.data.bids}
                  selectedIds={selectedIds}
                  canSelect={resource.data.request.status === 'BIDDING'}
                  needed={resource.data.request.quantity ?? 0}
                  picked={totalQuantity}
                  onToggle={toggle}
                />
                {/* < 640 px: mỗi báo giá là một thẻ, ô chọn nằm trong label cao ≥ 44 px (NFR-14, issue #93) */}
                <ul className="grid gap-3 sm:hidden">
                  {resource.data.bids.map((bid) => {
                    const selectable =
                      bid.status === 'SUBMITTED' && resource.data.request.status === 'BIDDING';
                    return (
                      <li
                        key={bid.id}
                        className={`grid gap-2 rounded-control border border-paper-edge p-3 text-sm ${bid.status === 'WITHDRAWN' ? 'text-ink-muted opacity-60' : ''}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                          <span className="min-w-0 break-words">
                            {bid.artisan.slug ? (
                              <Link
                                className="inline-flex min-h-touch items-center text-brand underline"
                                to={`/showroom/${encodeURIComponent(bid.artisan.slug)}`}
                              >
                                {bid.artisan.name}
                              </Link>
                            ) : (
                              bid.artisan.name
                            )}
                          </span>
                          <StatusBadge kind="bid" status={bid.status} />
                        </div>
                        <BidMarks marks={highlights.get(bid.id)} />
                        <dl className="grid grid-cols-2 gap-x-3 gap-y-1">
                          <dt className="text-ink-muted">Đơn giá</dt>
                          <dd>{formatVnd(bid.unitPrice)}</dd>
                          <dt className="text-ink-muted">Số lượng nhận</dt>
                          <dd>{formatThousands(bid.quantity)} chiếc</dd>
                          <dt className="text-ink-muted">Thành tiền</dt>
                          <dd>{formatVnd(bid.totalAmount)}</dd>
                          <dt className="text-ink-muted">Ngày hoàn thành</dt>
                          <dd>
                            {formatCalendarDate(bid.completionDate)}
                            {bid.isLate && (
                              <span className="block text-xs text-accent">Trễ hạn giao</span>
                            )}
                          </dd>
                          <dt className="text-ink-muted">Phiên bản</dt>
                          <dd>{bid.currentVersion}</dd>
                        </dl>
                        {choosing && (
                          <label
                            className={`flex min-h-touch items-center gap-3 rounded-control border border-paper-edge px-3 font-semibold ${selectable ? 'cursor-pointer' : 'cursor-not-allowed text-ink-muted'}`}
                          >
                            <input
                              className="h-5 w-5"
                              type="checkbox"
                              checked={selectedIds.has(bid.id)}
                              disabled={!selectable}
                              onChange={() => toggle(bid)}
                            />
                            Chọn báo giá của {bid.artisan.name}
                          </label>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <div className="hidden overflow-x-auto sm:block">
                  <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-paper-edge text-ink-muted">
                        {choosing && <th className="p-3">Chọn</th>}
                        <th className="p-3">Hộ</th>
                        <th className="p-3">Đơn giá</th>
                        <th className="p-3">Số lượng nhận</th>
                        <th className="p-3">Thành tiền</th>
                        <th className="p-3">Ngày hoàn thành</th>
                        <th className="p-3">Phiên bản</th>
                        <th className="p-3">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resource.data.bids.map((bid, index) => {
                        const fresh = open && unsealed.has(`${bid.id}:${bid.currentVersion}`);
                        return (
                          <tr
                            key={bid.id}
                            style={fresh ? { ['--i' as string]: index } : undefined}
                            className={`border-b border-paper-edge align-top ${bid.status === 'WITHDRAWN' ? 'text-ink-muted opacity-60' : ''} ${fresh ? 'vc-unseal' : ''}`}
                          >
                            {choosing && (
                              <td className="p-1">
                                <label className="flex min-h-touch min-w-touch cursor-pointer items-center justify-center">
                                  <input
                                    className="h-5 w-5"
                                    aria-label={`Chọn báo giá của ${bid.artisan.name}`}
                                    type="checkbox"
                                    checked={selectedIds.has(bid.id)}
                                    disabled={
                                      bid.status !== 'SUBMITTED' ||
                                      resource.data.request.status !== 'BIDDING'
                                    }
                                    onChange={() => toggle(bid)}
                                  />
                                </label>
                              </td>
                            )}
                            <td className="p-3 font-semibold">
                              {fresh && <span aria-hidden="true" className="vc-unseal-seal" />}
                              {bid.artisan.slug ? (
                                <Link
                                  className="inline-flex min-h-touch items-center text-brand underline"
                                  to={`/showroom/${encodeURIComponent(bid.artisan.slug)}`}
                                >
                                  {bid.artisan.name}
                                </Link>
                              ) : (
                                bid.artisan.name
                              )}
                              <BidMarks marks={highlights.get(bid.id)} />
                            </td>
                            <td className="p-3">{formatVnd(bid.unitPrice)}</td>
                            <td className="p-3">{formatThousands(bid.quantity)} chiếc</td>
                            <td className="p-3">{formatVnd(bid.totalAmount)}</td>
                            <td className="p-3">
                              {formatCalendarDate(bid.completionDate)}
                              {bid.isLate && (
                                <span className="block text-xs text-accent">Trễ hạn giao</span>
                              )}
                            </td>
                            <td className="p-3">{bid.currentVersion}</td>
                            <td className="p-3">
                              <StatusBadge kind="bid" status={bid.status} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            {/* Thanh tổng và nút chốt chỉ có nghĩa khi còn nhận báo giá; sau chốt phần việc đã nằm ở khối trên */}
            {resource.data.request.status === 'BIDDING' && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-paper-muted p-4">
                <div className="text-sm">
                  <p>
                    Đã chọn:{' '}
                    <strong>
                      {formatThousands(totalQuantity)} /{' '}
                      {formatThousands(resource.data.request.quantity ?? 0)} chiếc
                    </strong>
                  </p>
                  <p className="text-ink-muted">Tổng thành tiền: {formatVnd(totalAmount)}</p>
                  {totalQuantity < (resource.data.request.quantity ?? 0) && (
                    <p className="text-accent">
                      Còn thiếu{' '}
                      {formatThousands((resource.data.request.quantity ?? 0) - totalQuantity)}{' '}
                      chiếc.
                    </p>
                  )}
                  {totalQuantity > (resource.data.request.quantity ?? 0) && (
                    <p className="text-accent">
                      Vượt {formatThousands(totalQuantity - (resource.data.request.quantity ?? 0))}{' '}
                      chiếc; có thể chốt sau khi xác nhận.
                    </p>
                  )}
                </div>
                <Button
                  loading={pending}
                  disabled={selected.length === 0}
                  onClick={() => void confirmAcceptance()}
                >
                  Chốt báo giá
                </Button>
              </div>
            )}
          </Card>

          <Card padded className="grid gap-4">
            <h2 className="font-display text-xl font-bold">Lịch sử trạng thái</h2>
            <StatusHistoryList items={resource.data.history} names={names} collapseAfter={6} />
          </Card>
        </>
      )}
    </section>
  );
}
