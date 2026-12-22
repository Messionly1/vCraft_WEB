import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useLoad } from '../../shared/api/useLoad';
import { formatCalendarDate, formatThousands, formatVnd } from '../../shared/lib/format';
import {
  ButtonLink,
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  PageHeader,
  SkeletonGrid,
  StatusBadge,
  statusInfo,
} from '../../shared/ui';
import { getMyShowroom, listMyAllotments, listMySubmittedBids, listQuoteRequests } from './api';
import { EmptyEnvelopeArt, FoldedFanArt } from './visual/EmptyArt';
import { Ledger, MatchSeal } from './visual/Ledger';
import { ProgressFan } from './visual/ProgressFan';
import { ActionLink } from '../../shared/ui/ActionLink';

async function firstActiveAllotments(signal: AbortSignal) {
  const active: Awaited<ReturnType<typeof listMyAllotments>>['items'] = [];
  let page = 1;
  // The progress fan shows up to 8; one more than that tells "8" from "more than 8".
  while (active.length < 9) {
    const result = await listMyAllotments({ page }, signal);
    active.push(...result.items.filter(({ status }) => status !== 'DELIVERED'));
    if (page * result.meta.pageSize >= result.meta.total || result.items.length === 0) break;
    page += 1;
  }
  return { items: active.slice(0, 8), more: active.length > 8 };
}

export default function ArtisanDashboardPage() {
  const load = useCallback(async (signal: AbortSignal) => {
    const [showroom, requests, bids, allotments] = await Promise.all([
      getMyShowroom(signal),
      listQuoteRequests({ state: 'OPEN', page: 1 }, signal),
      listMySubmittedBids(signal),
      firstActiveAllotments(signal),
    ]);
    const matches = requests.items.filter(({ isMatch }) => isMatch);
    return {
      showroom,
      requests: matches.slice(0, 4),
      matchCount: matches.length,
      // Only the newest page of the floor is read: when there is more, say what was counted.
      scanned: requests.meta.total > requests.items.length ? requests.items.length : undefined,
      bids: bids.items.slice(0, 4),
      bidTotal: bids.meta.total,
      allotments: allotments.items,
      moreAllotments: allotments.more,
    };
  }, []);
  const { resource, reload } = useLoad(load);
  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Bảng làm việc xưởng"
        description="Theo dõi showroom, yêu cầu phù hợp và báo giá đang chờ."
      />
      {resource.status === 'loading' && <SkeletonGrid count={4} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          <Card padded className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-ink-muted">Showroom</p>
              <h2 className="font-display text-xl font-semibold">{resource.data.showroom.name}</h2>
              <div className="mt-2">
                <StatusBadge kind="showroom" status={resource.data.showroom.status} />
              </div>
              {resource.data.showroom.missingForPublish.length > 0 && (
                <p className="mt-2 text-sm text-warning">
                  Còn {resource.data.showroom.missingForPublish.length} mục cần hoàn thiện để công
                  khai.
                </p>
              )}
            </div>
            <ButtonLink to="/xuong/showroom" variant="secondary">
              Quản lý showroom
            </ButtonLink>
          </Card>
          <Ledger
            title="Sổ cái hôm nay"
            lines={[
              {
                label: resource.data.scanned
                  ? `Hợp xưởng trong ${resource.data.scanned} yêu cầu mới nhất`
                  : 'Yêu cầu hợp xưởng trên sàn',
                value: String(resource.data.matchCount),
                to: '/san-yeu-cau',
                seal: resource.data.matchCount > 0 ? <MatchSeal /> : undefined,
              },
              {
                label: 'Báo giá đang chờ',
                value: String(resource.data.bidTotal),
                to: '/xuong/bao-gia',
              },
              {
                label: 'Phần việc đang làm',
                value: `${resource.data.allotments.length}${resource.data.moreAllotments ? '+' : ''}`,
                to: '/xuong/phan-viec',
              },
            ]}
          />
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="grid content-start gap-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-xl font-semibold">Yêu cầu phù hợp mới</h2>
                <ActionLink to="/san-yeu-cau">Xem sàn</ActionLink>
              </div>
              {resource.data.requests.length ? (
                <ul className="grid gap-3">
                  {resource.data.requests.map((item) => (
                    <Card as="li" key={item.id} accent="brand">
                      <CardBody>
                        <Link
                          className="inline-flex min-h-touch items-center font-semibold text-brand-dark hover:text-accent"
                          to={`/san-yeu-cau/${item.id}`}
                        >
                          {item.title}
                        </Link>
                        <p className="text-sm text-ink-muted">
                          {formatThousands(item.quantity)} chiếc · hạn{' '}
                          {formatCalendarDate(item.bidDeadline)}
                        </p>
                      </CardBody>
                    </Card>
                  ))}
                </ul>
              ) : (
                <EmptyState icon={<FoldedFanArt />} title="Chưa có yêu cầu phù hợp mới" />
              )}
            </section>
            <section className="grid content-start gap-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-xl font-semibold">Báo giá đang chờ</h2>
                <ActionLink to="/xuong/bao-gia">Xem tất cả</ActionLink>
              </div>
              {resource.data.bids.length ? (
                <ul className="grid gap-3">
                  {resource.data.bids.map((bid) => (
                    <Card as="li" key={bid.id} accent={statusInfo('bid', bid.status).tone}>
                      <CardBody>
                        <Link
                          className="inline-flex min-h-touch items-center font-semibold text-brand-dark hover:text-accent"
                          to={`/xuong/bao-gia/${bid.id}`}
                        >
                          {bid.quoteRequest.title}
                        </Link>
                        <p className="text-sm text-ink-muted">
                          {formatThousands(bid.quantity)} chiếc · {formatVnd(bid.unitPrice)}/chiếc ·
                          hoàn thành {formatCalendarDate(bid.completionDate)}
                        </p>
                        <StatusBadge kind="bid" status={bid.status} />
                      </CardBody>
                    </Card>
                  ))}
                </ul>
              ) : (
                <EmptyState icon={<EmptyEnvelopeArt />} title="Chưa có báo giá đang chờ" />
              )}
            </section>
          </div>
          <section className="grid content-start gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold">Phần việc đang làm</h2>
              <ActionLink to="/xuong/phan-viec">Xem tất cả</ActionLink>
            </div>
            {resource.data.allotments.length > 0 && (
              <ProgressFan
                more={resource.data.moreAllotments}
                items={resource.data.allotments.map((allotment) => ({
                  id: allotment.id,
                  title: allotment.quoteRequest.title,
                  quantity: allotment.quantity,
                  progressPercent: allotment.progressPercent,
                  committedDate: allotment.committedDate,
                  isOverdue: allotment.isOverdue,
                }))}
              />
            )}
            {resource.data.allotments.length ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {resource.data.allotments.slice(0, 4).map((allotment) => (
                  <Card
                    as="li"
                    key={allotment.id}
                    accent={statusInfo('allotment', allotment.status).tone}
                  >
                    <CardBody>
                      <Link
                        className="inline-flex min-h-touch items-center font-semibold text-brand-dark hover:text-accent"
                        to={`/xuong/phan-viec/${allotment.id}`}
                      >
                        {allotment.quoteRequest.title}
                      </Link>
                      <p className="text-sm text-ink-muted">
                        {formatThousands(allotment.quantity)} chiếc · hạn{' '}
                        {formatCalendarDate(allotment.committedDate)}
                      </p>
                      <p className="text-sm">
                        Tiến độ {allotment.progressPercent}%
                        {allotment.isOverdue && <span className="ml-2 text-accent">Trễ hạn</span>}
                      </p>
                      <StatusBadge kind="allotment" status={allotment.status} />
                    </CardBody>
                  </Card>
                ))}
              </ul>
            ) : (
              <EmptyState icon={<FoldedFanArt />} title="Chưa có phần việc được giao" />
            )}
          </section>
        </>
      )}
    </section>
  );
}
