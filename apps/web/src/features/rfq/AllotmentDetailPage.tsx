import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLoad } from '../../shared/api/useLoad';
import { useLiveNews } from '../../shared/api/useLiveNews';
import type { Schemas } from '../../shared/api/client';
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
  FormField,
  Input,
  LiveBadge,
  PageHeader,
  QuickPicks,
  Select,
  SkeletonText,
  StatusBadge,
  Textarea,
  useConfirm,
} from '../../shared/ui';
import { stampSeal } from '../../shared/ui/stampSeal';
import { listMyBatches } from '../batch/api';
import {
  addAllotmentProgress,
  getAllotment,
  handOverAllotment,
  linkAllotmentBatch,
  startAllotment,
  unlinkAllotmentBatch,
} from './api';
import { FanRange } from '../../shared/ui/FanRange';
import { WholesaleJourney } from '../../shared/ui/WholesaleJourney';
import { AllotmentFanProgress } from './visual/AllotmentFanProgress';
import { AllotmentRiver } from './visual/AllotmentRiver';

const PROGRESS_PICKS = [25, 50, 75, 100].map((value) => ({
  label: `${value}%`,
  value: String(value),
}));

type PageData = {
  allotment: Schemas['Allotment'];
  batches: Schemas['MyBatchListItem'][];
  batchError?: unknown;
};

export default function AllotmentDetailPage() {
  const { allotmentId = '' } = useParams();
  const askConfirm = useConfirm();
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState<unknown>();
  const [percent, setPercent] = useState('');
  const [progressError, setProgressError] = useState<string>();
  const [progressNote, setProgressNote] = useState('');
  const [batchId, setBatchId] = useState('');
  const [handoverNote, setHandoverNote] = useState('');
  const load = useCallback(
    async (signal: AbortSignal): Promise<PageData> => {
      const [allotment, batchResult] = await Promise.all([
        getAllotment(allotmentId, signal),
        (async () => {
          try {
            const firstPage = await listMyBatches({ page: 1 }, signal);
            const batches = [...firstPage.items];
            for (let page = 2; batches.length < firstPage.meta.total; page += 1) {
              const nextPage = await listMyBatches({ page }, signal);
              if (nextPage.items.length === 0) break;
              batches.push(...nextPage.items);
            }
            return { batches };
          } catch (error) {
            if (signal.aborted) throw error;
            return { batches: [] as Schemas['MyBatchListItem'][], error };
          }
        })(),
      ]);
      return {
        allotment,
        batches: batchResult.batches,
        ...('error' in batchResult ? { batchError: batchResult.error } : {}),
      };
    },
    [allotmentId],
  );
  // The buyer's delivery confirmation arrives without reloading.
  const { resource, reload } = useLoad(load, { liveMs: 15_000 });
  useLiveNews(resource.status === 'ready' ? resource.data.allotment : undefined, (before, after) =>
    before.status !== after.status && after.status === 'DELIVERED'
      ? ['Người mua đã xác nhận nhận hàng']
      : [],
  );

  async function mutate(action: () => Promise<unknown>) {
    if (pending) return;
    setPending(true);
    setActionError(undefined);
    try {
      await action();
      setPercent('');
      setProgressError(undefined);
      setProgressNote('');
      setHandoverNote('');
      reload();
    } catch (error) {
      setActionError(error);
      reload();
    } finally {
      setPending(false);
    }
  }

  async function addProgress() {
    const value = Number(percent);
    if (!Number.isInteger(value) || value < 0 || value > 100) {
      setProgressError('Tiến độ phải là số nguyên từ 0 đến 100%.');
      return;
    }
    setProgressError(undefined);
    await mutate(() =>
      addAllotmentProgress(allotmentId, {
        percent: value,
        ...(progressNote.trim() ? { note: progressNote.trim() } : {}),
      }),
    );
  }

  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-4 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        breadcrumbs={[{ label: 'Phần việc của tôi', to: '/xuong/phan-viec' }]}
        title={
          resource.status === 'ready'
            ? resource.data.allotment.quoteRequest.title
            : 'Chi tiết phần việc'
        }
        description={
          resource.status === 'ready'
            ? `Phần việc của ${resource.data.allotment.artisan?.name ?? 'xưởng'}`
            : undefined
        }
      />
      {resource.status === 'loading' && <SkeletonText lines={8} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' &&
        (() => {
          const { allotment, batches } = resource.data;
          const canEdit = allotment.status === 'IN_PRODUCTION';
          const attachedIds = new Set(allotment.batches.map(({ id }) => id));
          const availableBatches = batches;
          return (
            <>
              <WholesaleJourney
                current={
                  allotment.status === 'DELIVERED' && allotment.batches.length > 0
                    ? 'trace'
                    : allotment.status === 'HANDED_OVER' || allotment.status === 'DELIVERED'
                      ? 'handover'
                      : 'production'
                }
                links={{
                  request: `/san-yeu-cau/${allotment.quoteRequest.id}`,
                  trace: allotment.batches[0]?.publicUrl,
                }}
                note="Tiến độ phần việc do xưởng cập nhật. Nhật ký và ảnh thực tế nằm trong hộ chiếu QR của từng lô."
              />
              {actionError != null && <ErrorBanner error={actionError} onRetry={reload} />}
              <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
                <Card padded className="grid gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-xl font-bold">Tình trạng phần việc</h2>
                    <span className="flex flex-wrap items-center gap-2">
                      {allotment.status !== 'DELIVERED' && <LiveBadge />}
                      <StatusBadge kind="allotment" status={allotment.status} />
                    </span>
                  </div>
                  <AllotmentRiver
                    className="py-1"
                    status={allotment.status}
                    isOverdue={allotment.isOverdue}
                  />
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-ink-muted">Số lượng</dt>
                      <dd className="font-semibold">{formatThousands(allotment.quantity)} chiếc</dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Đơn giá</dt>
                      <dd className="font-semibold">{formatVnd(allotment.unitPrice)}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Thành tiền</dt>
                      <dd className="font-semibold">{formatVnd(allotment.totalAmount)}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Hoàn thành cam kết</dt>
                      <dd className="font-semibold">
                        {formatCalendarDate(allotment.committedDate)}
                      </dd>
                    </div>
                  </dl>
                  <AllotmentFanProgress
                    percent={allotment.progressPercent}
                    isOverdue={allotment.isOverdue}
                  />
                  {allotment.buyerContact && (
                    <div className="rounded-control bg-brand-50 p-4 text-sm">
                      <h2 className="mb-1 font-semibold">Liên hệ người mua</h2>
                      <p>{allotment.buyerContact.email}</p>
                      {allotment.buyerContact.phone && <p>{allotment.buyerContact.phone}</p>}
                    </div>
                  )}
                  {allotment.status === 'AWARDED' && (
                    <Button
                      loading={pending}
                      onClick={() => void mutate(() => startAllotment(allotmentId))}
                    >
                      Bắt đầu sản xuất
                    </Button>
                  )}
                  {canEdit && (
                    <form
                      className="grid gap-3 rounded-control border border-paper-edge p-4"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void addProgress();
                      }}
                    >
                      <h2 className="font-semibold">Cập nhật tiến độ</h2>
                      <FormField label="Phần trăm hoàn thành" required>
                        <Input
                          aria-invalid={progressError ? true : undefined}
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          placeholder={`Hiện ${allotment.progressPercent}%`}
                          value={percent}
                          onChange={(event) => {
                            setPercent(event.target.value);
                            setProgressError(undefined);
                          }}
                        />
                      </FormField>
                      <FanRange
                        aria-label="Kéo để chọn phần trăm hoàn thành"
                        min="0"
                        max="100"
                        step="5"
                        value={percent === '' ? allotment.progressPercent : Number(percent) || 0}
                        onChange={(event) => {
                          setPercent(event.target.value);
                          setProgressError(undefined);
                        }}
                      />
                      <QuickPicks
                        label="Chọn nhanh tiến độ"
                        picks={PROGRESS_PICKS}
                        value={percent}
                        onPick={(value) => {
                          setPercent(value);
                          setProgressError(undefined);
                        }}
                      />
                      {progressError && (
                        <p className="text-sm text-danger" role="alert">
                          {progressError}
                        </p>
                      )}
                      <FormField label="Ghi chú">
                        <Textarea
                          maxLength={500}
                          value={progressNote}
                          onChange={(event) => setProgressNote(event.target.value)}
                        />
                      </FormField>
                      <Button type="submit" loading={pending} disabled={percent === ''}>
                        Lưu tiến độ
                      </Button>
                    </form>
                  )}
                </Card>
                <div className="grid min-w-0 gap-4">
                  <Card padded className="grid gap-4">
                    <h2 className="font-display text-xl font-bold">Lô sản xuất</h2>
                    {resource.data.batchError != null && (
                      <ErrorBanner error={resource.data.batchError} onRetry={reload} />
                    )}
                    {allotment.batches.length ? (
                      <ul className="grid gap-2">
                        {allotment.batches.map((batch) => (
                          <li
                            className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-paper-edge p-3"
                            key={batch.id}
                          >
                            <div>
                              <Link
                                className="inline-flex min-h-touch items-center font-semibold text-brand underline"
                                to={batch.publicUrl}
                              >
                                Lô {batch.code}
                              </Link>
                              <p className="text-sm text-ink-muted">{batch.productName}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusBadge kind="batch" status={batch.status} />
                              {canEdit && (
                                <Button
                                  size="sm"
                                  variant="danger"
                                  loading={pending}
                                  onClick={() =>
                                    void mutate(() => unlinkAllotmentBatch(allotment.id, batch.id))
                                  }
                                >
                                  Gỡ lô
                                </Button>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-ink-muted">Chưa gắn lô nào.</p>
                    )}
                    {canEdit && (
                      <div className="flex flex-wrap items-end gap-3">
                        <FormField className="min-w-56 flex-1" label="Chọn lô của xưởng">
                          <Select
                            value={batchId}
                            onChange={(event) => setBatchId(event.target.value)}
                          >
                            <option value="">Chọn lô</option>
                            {availableBatches
                              .filter((item) => !attachedIds.has(item.id))
                              .map((item) => (
                                <option key={item.id} value={item.id}>
                                  {item.code} · {item.product.name}
                                </option>
                              ))}
                          </Select>
                        </FormField>
                        <Button
                          disabled={!batchId}
                          loading={pending}
                          onClick={() =>
                            void mutate(async () => {
                              await linkAllotmentBatch(allotment.id, batchId);
                              setBatchId('');
                            })
                          }
                        >
                          Gắn lô
                        </Button>
                      </div>
                    )}
                  </Card>
                  <Card padded className="grid gap-3">
                    <h2 className="font-display text-xl font-bold">Lịch sử tiến độ</h2>
                    {allotment.progressUpdates.length ? (
                      <ol className="grid gap-3">
                        {allotment.progressUpdates.map((update) => (
                          <li
                            className="relative border-l-2 border-paper-edge pl-4 text-sm"
                            key={update.id}
                          >
                            <span
                              aria-hidden="true"
                              className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-brand"
                            />
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                              <strong className="font-display text-base tabular-nums">
                                {update.percent}%
                              </strong>
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-24 overflow-hidden rounded-full bg-paper-dark"
                              >
                                <span
                                  className="block h-full rounded-full bg-brand"
                                  style={{
                                    width: `${Math.max(0, Math.min(100, update.percent))}%`,
                                  }}
                                />
                              </span>
                              <time className="text-ink-muted" dateTime={update.createdAt}>
                                {formatDateTimeVN(update.createdAt)}
                              </time>
                            </div>
                            {update.note && <p className="mt-1 text-ink-muted">{update.note}</p>}
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="text-sm text-ink-muted">Chưa có cập nhật.</p>
                    )}
                  </Card>
                  {canEdit && (
                    <Card padded className="grid gap-3">
                      <h2 className="font-display text-xl font-bold">Báo bàn giao</h2>
                      <FormField label="Ghi chú bàn giao">
                        <Textarea
                          maxLength={500}
                          value={handoverNote}
                          onChange={(event) => setHandoverNote(event.target.value)}
                        />
                      </FormField>
                      <Button
                        variant="secondary"
                        disabled={allotment.batches.length === 0}
                        loading={pending}
                        onClick={async () => {
                          if (
                            await askConfirm({
                              message: 'Xác nhận báo bàn giao phần việc này?',
                              confirmLabel: 'Báo bàn giao',
                            })
                          )
                            void mutate(async () => {
                              await handOverAllotment(
                                allotmentId,
                                handoverNote.trim() || undefined,
                              );
                              stampSeal('Đã bàn giao');
                            });
                        }}
                      >
                        Báo bàn giao
                      </Button>
                      {allotment.batches.length === 0 && (
                        <p className="text-sm text-ink-muted">
                          Cần gắn ít nhất một lô trước khi báo bàn giao.
                        </p>
                      )}
                    </Card>
                  )}
                </div>
              </div>
              {allotment.status === 'DELIVERED' && (
                <p className="rounded-control bg-success-soft p-4 text-sm font-semibold text-success">
                  Người mua đã xác nhận nhận phần việc này.
                </p>
              )}
            </>
          );
        })()}
    </section>
  );
}
