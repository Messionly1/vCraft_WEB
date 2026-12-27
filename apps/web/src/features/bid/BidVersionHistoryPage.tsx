import { useCallback, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useLoad } from '../../shared/api/useLoad';
import {
  formatCalendarDate,
  formatDateTimeVN,
  formatThousands,
  formatVnd,
} from '../../shared/lib/format';
import {
  ButtonLink,
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  ImageFrame,
  PageHeader,
  SkeletonGrid,
  cn,
} from '../../shared/ui';
import type { Schemas } from '../../shared/api/client';
import { getBid } from './api';
import { changeText } from './table/TeaTable';
import { versionChanges, type VersionChange } from './table/timeline';

export default function BidVersionHistoryPage({ buyer = false }: { buyer?: boolean }) {
  const { bidId = '', requestId } = useParams();
  const load = useCallback((signal: AbortSignal) => getBid(bidId, signal), [bidId]);
  const { resource, reload } = useLoad(load);
  // Each version against the one before it by number, whatever order the API sends.
  const previous = useMemo(() => {
    if (resource.status !== 'ready') return new Map<number, Schemas['BidVersion']>();
    const sorted = [...resource.data.versions].sort((a, b) => a.versionNo - b.versionNo);
    return new Map(sorted.slice(1).map((version, index) => [version.versionNo, sorted[index]!]));
  }, [resource]);
  const back = buyer ? `/mua-si/yeu-cau/${requestId}/bao-gia/${bidId}` : `/xuong/bao-gia/${bidId}`;

  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-5 px-4 py-6 sm:px-6 sm:py-8">
      {resource.status === 'loading' && <SkeletonGrid count={3} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          {buyer && requestId !== resource.data.quoteRequest.id ? (
            <EmptyState
              title="Không tìm thấy báo giá trong yêu cầu này"
              action={<ButtonLink to="/mua-si/yeu-cau">Về yêu cầu của tôi</ButtonLink>}
            />
          ) : (
            <>
              <PageHeader
                title="Lịch sử phiên bản báo giá"
                description={resource.data.quoteRequest.title}
                breadcrumbs={[{ label: 'Quay lại báo giá', to: back }]}
              />
              {resource.data.versions.length ? (
                // A thread down the left joins the versions, newest on top, each one sealed with its number.
                <ol className="relative grid min-w-0 gap-4 before:absolute before:bottom-6 before:left-[1.1rem] before:top-6 before:w-px before:bg-paper-edge sm:before:left-[1.35rem]">
                  {resource.data.versions.map((version) => {
                    const before = previous.get(version.versionNo);
                    const changes = before ? versionChanges(before, version) : [];
                    return (
                      <li key={version.versionNo} className="relative flex min-w-0 gap-3 sm:gap-4">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'relative z-[1] mt-4 grid size-9 shrink-0 place-items-center rounded-full border-2 font-display text-base font-bold sm:size-11 sm:text-lg',
                            version.isAccepted
                              ? 'border-success bg-success-soft text-success'
                              : version.isCurrent
                                ? 'border-accent bg-accent text-paper-light'
                                : 'border-paper-edge bg-paper-light text-ink-muted',
                          )}
                        >
                          {version.versionNo}
                        </span>
                        <Card
                          className="min-w-0 flex-1"
                          accent={
                            version.isAccepted ? 'success' : version.isCurrent ? 'brand' : undefined
                          }
                        >
                          <CardBody className="gap-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h2 className="font-display text-lg font-semibold">
                                Phiên bản {version.versionNo}
                                <time
                                  dateTime={version.createdAt}
                                  className="ml-2 font-sans text-sm font-normal text-ink-muted"
                                >
                                  {formatDateTimeVN(version.createdAt)}
                                </time>
                              </h2>
                              <div className="flex flex-wrap gap-2">
                                {version.isCurrent && (
                                  <span className="rounded-pill bg-brand-50 px-3 py-1 text-sm font-medium text-brand">
                                    Đang hiệu lực
                                  </span>
                                )}
                                {version.isAccepted && (
                                  <span className="rounded-pill bg-success-soft px-3 py-1 text-sm font-medium text-success">
                                    Được chốt
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="text-sm text-ink-muted">
                              <span className="font-semibold tabular-nums text-ink">
                                {formatVnd(version.unitPrice)}
                              </span>{' '}
                              / chiếc · {formatThousands(version.quantity)} chiếc ·{' '}
                              <span className="tabular-nums">{formatVnd(version.totalAmount)}</span>{' '}
                              · xong {formatCalendarDate(version.completionDate)}
                            </p>
                            {before && <ChangeList changes={changes} from={before.versionNo} />}
                            {version.note && (
                              <p className="whitespace-pre-wrap break-words border-l-2 border-paper-edge pl-3 text-sm italic">
                                {version.note}
                              </p>
                            )}
                            {version.sampleImages.length > 0 && (
                              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
                                {version.sampleImages.map((image) => (
                                  <li key={image.id} className="overflow-hidden rounded-control">
                                    <ImageFrame
                                      image={image}
                                      variant="thumb"
                                      ratio="1/1"
                                      alt={image.alt ?? 'Ảnh mẫu báo giá'}
                                    />
                                  </li>
                                ))}
                              </ul>
                            )}
                          </CardBody>
                        </Card>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <EmptyState title="Chưa có phiên bản báo giá" />
              )}
              <ButtonLink variant="secondary" to={back}>
                Quay lại báo giá
              </ButtonLink>
            </>
          )}
        </>
      )}
    </section>
  );
}

/** What this version changed against the one before it: ▼ lower, ▲ higher (dates: ▼ earlier). */
function ChangeList({ changes, from }: { changes: VersionChange[]; from: number }) {
  if (!changes.length)
    return (
      <p className="text-sm text-ink-muted">
        So với phiên bản {from}: giữ nguyên giá, số lượng và ngày hoàn thành.
      </p>
    );
  return (
    <div className="rounded-control bg-paper px-3 py-2 text-sm">
      <p className="mb-1 text-ink-muted">So với phiên bản {from}:</p>
      <ul className="grid gap-0.5">
        {changes.map((change) => {
          const down = change.to < change.from;
          return (
            <li key={change.field} className="flex gap-2">
              <span
                aria-hidden="true"
                className={cn('w-3 shrink-0', down ? 'text-success' : 'text-accent')}
              >
                {down ? '▼' : '▲'}
              </span>
              <span className="min-w-0 tabular-nums">{changeText(change)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
