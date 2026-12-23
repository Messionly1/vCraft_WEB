import { useCallback } from 'react';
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
} from '../../shared/ui';
import { getBid } from './api';

export default function BidVersionHistoryPage({ buyer = false }: { buyer?: boolean }) {
  const { bidId = '', requestId } = useParams();
  const load = useCallback((signal: AbortSignal) => getBid(bidId, signal), [bidId]);
  const { resource, reload } = useLoad(load);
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
                <ol className="grid min-w-0 gap-3">
                  {resource.data.versions.map((version) => (
                    <Card as="li" key={version.versionNo}>
                      <CardBody className="gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className="font-display text-lg font-semibold">
                            Phiên bản {version.versionNo}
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
                        <div className="grid gap-1 text-sm sm:grid-cols-2">
                          <span>Đơn giá: {formatVnd(version.unitPrice)} / chiếc</span>
                          <span>Số lượng nhận: {formatThousands(version.quantity)} chiếc</span>
                          <span>Thành tiền: {formatVnd(version.totalAmount)}</span>
                          <span>Hoàn thành: {formatCalendarDate(version.completionDate)}</span>
                          <time dateTime={version.createdAt}>
                            Tạo lúc {formatDateTimeVN(version.createdAt)}
                          </time>
                        </div>
                        {version.note && (
                          <p className="whitespace-pre-wrap break-words text-sm">{version.note}</p>
                        )}
                        {version.sampleImages.length > 0 && (
                          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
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
                  ))}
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
