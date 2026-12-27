import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import { RequireRole } from '../../shared/auth/RequireRole';
import { formatCalendarDate, formatThousands } from '../../shared/lib/format';
import {
  Button,
  ButtonLink,
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Skeleton,
  SkeletonText,
  StatusBadge,
  useConfirm,
} from '../../shared/ui';
import {
  completeBatch,
  deleteBatch,
  deleteBatchMilestone,
  getMyBatch,
  listProcessStages,
  updateBatch,
} from './api';
import { BatchForm } from './BatchForm';
import { BatchQr } from './BatchQr';
import { TagSheet } from './tags/TagSheet';
import { MilestoneTimeline, MilestoneTimelineSkeleton } from './MilestoneTimeline';
import { BambooTally } from './tally/BambooTally';

const loadStages = (signal: AbortSignal) => listProcessStages(signal);

const listPath = '/xuong/lo';
const detailColumns = 'grid min-w-0 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]';

function BatchDetail({ batch, reload }: { batch: Schemas['MyBatchDetail']; reload(): void }) {
  const askConfirm = useConfirm();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  const inProduction = batch.status === 'IN_PRODUCTION';
  const base = `${listPath}/${batch.id}`;
  // The tally is an extra view over the log: if stages fail to load the page still works without it.
  const stages = useLoad(loadStages).resource;

  async function confirmAction(
    message: string,
    action: () => Promise<unknown>,
    after: () => void = reload,
  ) {
    if (pending || !(await askConfirm(message))) return;
    setError(undefined);
    setPending(true);
    try {
      await action();
      after();
    } catch (caught) {
      setError(caught);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-page min-w-0 gap-6 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title={batch.code}
        description={batch.product.name}
        breadcrumbs={[{ label: 'Lô của tôi', to: listPath }]}
      />
      {error != null && <ErrorBanner error={error} />}
      <div className={detailColumns}>
        <Card>
          <CardBody className="grid gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-semibold">Thông tin lô</h2>
              <StatusBadge kind="batch" status={batch.status} />
            </div>
            {editing ? (
              <BatchForm
                initial={batch}
                onReload={reload}
                onCancel={() => setEditing(false)}
                onSave={async (data) => {
                  await updateBatch(batch.id, {
                    ...data,
                    note: data.note ?? null,
                    version: batch.version,
                  });
                  setEditing(false);
                  reload();
                }}
              />
            ) : (
              <>
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <dt>Số lượng</dt>
                  <dd>{formatThousands(batch.quantity)} chiếc</dd>
                  <dt>Ngày bắt đầu</dt>
                  <dd>{formatCalendarDate(batch.startDate)}</dd>
                  {batch.completedDate && (
                    <>
                      <dt>Ngày hoàn thành</dt>
                      <dd>{formatCalendarDate(batch.completedDate)}</dd>
                    </>
                  )}
                </dl>
                {batch.note && (
                  <p className="whitespace-pre-wrap break-words text-sm text-ink-muted">
                    {batch.note}
                  </p>
                )}
                {inProduction && (
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" disabled={pending} onClick={() => setEditing(true)}>
                      Sửa lô
                    </Button>
                    <Button
                      disabled={pending || !batch.milestones.length}
                      onClick={() =>
                        void confirmAction(
                          'Đánh dấu lô Hoàn thành? Nhật ký sẽ được khóa sau thao tác này.',
                          () => completeBatch(batch.id),
                        )
                      }
                    >
                      Đánh dấu Hoàn thành
                    </Button>
                    {!batch.milestones.length && !batch.allotments.length && (
                      <Button
                        variant="danger"
                        disabled={pending}
                        onClick={() =>
                          void confirmAction(
                            `Xóa lô ${batch.code}? Mã QR sẽ không còn mở được.`,
                            () => deleteBatch(batch.id),
                            () => navigate(listPath),
                          )
                        }
                      >
                        Xóa lô
                      </Button>
                    )}
                  </div>
                )}
                {inProduction && !batch.milestones.length && (
                  <p className="text-sm text-ink-muted">
                    Thêm ít nhất một mốc để đánh dấu hoàn thành.
                  </p>
                )}
              </>
            )}
          </CardBody>
        </Card>
        <BatchQr code={batch.code} publicUrl={batch.publicUrl} />
      </div>
      <TagSheet batch={batch} />
      <section aria-labelledby="batch-allotments">
        <h2 id="batch-allotments" className="mb-2 font-display text-xl font-semibold">
          Phần việc đã gắn
        </h2>
        {batch.allotments.length ? (
          <ul className="grid gap-2">
            {batch.allotments.map((item) => (
              <li key={item.allotmentId} className="flex min-w-0 flex-wrap items-center gap-2">
                <ButtonLink
                  to={`/xuong/phan-viec/${encodeURIComponent(item.allotmentId)}`}
                  variant="ghost"
                >
                  {item.quoteRequestTitle}
                </ButtonLink>
                <StatusBadge kind="allotment" status={item.status} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Lô chưa gắn với phần việc nào." />
        )}
      </section>
      <section aria-labelledby="batch-timeline">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="batch-timeline" className="font-display text-2xl font-semibold">
            Nhật ký sản xuất
          </h2>
          {batch.milestones.length > 0 && inProduction && !pending && (
            <ButtonLink to={`${base}/moc/moi`}>Thêm mốc</ButtonLink>
          )}
        </div>
        {stages.status === 'ready' && stages.data.items.length > 0 && (
          <div className="mb-6">
            <BambooTally
              stages={stages.data.items}
              milestones={batch.milestones}
              addPath={inProduction && !pending ? `${base}/moc/moi` : undefined}
            />
          </div>
        )}
        {batch.milestones.length ? (
          <MilestoneTimeline
            compact
            milestones={batch.milestones}
            actions={
              inProduction
                ? (milestone) => (
                    <>
                      {!pending && (
                        <ButtonLink to={`${base}/moc/${milestone.id}`} variant="secondary">
                          Sửa mốc
                        </ButtonLink>
                      )}
                      <Button
                        variant="ghost"
                        disabled={pending}
                        onClick={() =>
                          void confirmAction(`Xóa mốc “${milestone.stageName}”?`, () =>
                            deleteBatchMilestone(batch.id, milestone.id),
                          )
                        }
                      >
                        Xóa mốc
                      </Button>
                    </>
                  )
                : undefined
            }
          />
        ) : (
          <EmptyState
            title="Chưa có mốc nhật ký"
            action={
              inProduction && !pending && <ButtonLink to={`${base}/moc/moi`}>Thêm mốc</ButtonLink>
            }
          />
        )}
      </section>
    </div>
  );
}

function BatchDetailLoader() {
  const { batchId = '' } = useParams();
  const load = useCallback((signal: AbortSignal) => getMyBatch(batchId, signal), [batchId]);
  const { resource, reload } = useLoad(load);
  if (resource.status === 'ready')
    return <BatchDetail key={batchId} batch={resource.data} reload={reload} />;
  return (
    <section className="mx-auto w-full max-w-page px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader title="Chi tiết lô" breadcrumbs={[{ label: 'Lô của tôi', to: listPath }]} />
      {resource.status === 'loading' ? (
        <div role="status" aria-label="Đang tải chi tiết lô" className="grid gap-6">
          <div className={detailColumns}>
            <Card padded className="grid content-start gap-4">
              <SkeletonText lines={5} />
              <Skeleton className="min-h-touch w-28" />
            </Card>
            <Card padded className="grid gap-3">
              <Skeleton className="h-6 w-28" />
              <Skeleton className="aspect-[1100/1182] w-full max-w-60" />
              <SkeletonText lines={1} />
            </Card>
          </div>
          <div className="grid justify-items-start gap-2">
            <Skeleton className="h-7 w-36" />
            <div className="flex items-center gap-2">
              <Skeleton className="min-h-touch w-32" />
              <Skeleton className="h-6 w-24" />
            </div>
          </div>
          <div className="grid gap-4">
            <Skeleton className="h-8 w-44" />
            <MilestoneTimelineSkeleton />
          </div>
        </div>
      ) : (
        <ErrorBanner error={resource.error} onRetry={reload} />
      )}
    </section>
  );
}

export default function BatchDetailPage() {
  return (
    <RequireRole roles={['ARTISAN']}>
      <BatchDetailLoader />
    </RequireRole>
  );
}
