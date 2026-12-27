import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError } from '../../shared/api/client';
import { usePageTitle } from '../../shared/lib/pageTitle';
import { useLoad } from '../../shared/api/useLoad';
import { formatCalendarDate, formatThousands } from '../../shared/lib/format';
import { useScrollProgress } from '../../shared/lib/scrollProgress';
import {
  ButtonLink,
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  ImageFrame,
  Lightbox,
  PageHeader,
  Skeleton,
  SkeletonText,
  StatusBadge,
} from '../../shared/ui';
import { MilestoneTimeline, MilestoneTimelineSkeleton } from '../batch/MilestoneTimeline';
import { getBatchTrace, tracePath } from './api';
import { TracePassport, TraceSeal } from './TracePassport';
import { ShareBar } from './trace/ShareBar';
import { TraceCertificate } from './trace/TraceCertificate';
import { Handscroll } from './trace/Handscroll';
import { InkVignette } from './trace/InkVignette';
import { ShareCard } from './trace/ShareCard';
import { ThemeStrip } from '../../shared/ui/themes/ThemedHero';
import { dateRangeLabel, tracePhotos, traceSummary } from './trace/summary';

type Milestone = Parameters<typeof traceSummary>[0][number];

/** Three facts above the log: how many stages, over which dates, how many photos. */
function SummaryStrip({ milestones }: { milestones: readonly Milestone[] }) {
  const summary = traceSummary(milestones);
  const facts = [
    { value: String(summary.stages), label: 'công đoạn đã ghi' },
    { value: dateRangeLabel(summary), label: 'thời gian làm' },
    { value: String(summary.photos), label: 'ảnh minh chứng' },
  ];
  return (
    <dl className="mb-4 grid grid-cols-3 divide-x divide-paper-edge overflow-hidden rounded-card border border-paper-edge bg-paper-light text-center">
      {facts.map(({ value, label }) => (
        <div key={label} className="flex min-w-0 flex-col-reverse gap-0.5 px-2 py-3">
          <dt className="text-xs text-ink-muted">{label}</dt>
          <dd className="break-words font-display text-base font-semibold text-brand-dark sm:text-xl">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const productColumns = 'grid min-w-0 gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]';
const pageWidth = 'mx-auto w-full max-w-3xl min-w-0 px-4 py-6 sm:px-6 sm:py-8';

export default function BatchTracePage() {
  const { code = '' } = useParams();
  const load = useCallback((signal: AbortSignal) => getBatchTrace(code, signal), [code]);
  const { resource, reload } = useLoad(load, { prefetched: [tracePath(code)] });
  const trace = resource.status === 'ready' ? resource.data : undefined;
  usePageTitle(
    trace && `Lô ${trace.batch.code} · ${trace.product.name}`,
    trace &&
      `Truy xuất lô ${trace.batch.code}: ${trace.product.name} của ${trace.showroom.name}, ${trace.milestones.length} mốc sản xuất.`,
  );
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const count = resource.status === 'ready' ? resource.data.milestones.length : 0;
  const progress = useScrollProgress(items, 0.55, count);
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);
  const photos = useMemo(
    () => (resource.status === 'ready' ? tracePhotos(resource.data.milestones) : undefined),
    [resource],
  );
  if (resource.status === 'loading') {
    return (
      <>
        <ThemeStrip theme="lua" />
        <section
          className={`${pageWidth} grid gap-6`}
          role="status"
          aria-label="Đang tải trang truy xuất"
        >
          <h1 className="sr-only">Truy xuất lô sản xuất</h1>
          <Card>
            <Skeleton className="aspect-video rounded-none" />
            <CardBody>
              <SkeletonText lines={4} />
            </CardBody>
          </Card>
          <Card>
            <CardBody className={productColumns}>
              <Skeleton className="aspect-[4/3]" />
              <SkeletonText lines={5} />
            </CardBody>
          </Card>
          <div className="grid gap-4">
            <Skeleton className="h-8 w-44" />
            <MilestoneTimelineSkeleton />
          </div>
        </section>
      </>
    );
  }
  if (resource.status === 'error') {
    const error = resource.error;
    if (error instanceof ApiError && error.status === 404) {
      return (
        <section className={pageWidth} role="alert">
          <PageHeader title="Không tìm thấy lô" />
          <EmptyState
            title="Kiểm tra lại mã trên sản phẩm"
            action={<ButtonLink to="/">Về trang chủ</ButtonLink>}
          />
        </section>
      );
    }
    return (
      <section className={pageWidth}>
        <PageHeader title="Truy xuất lô sản xuất" />
        <ErrorBanner error={error} onRetry={reload} />
      </section>
    );
  }

  const { showroom, product, batch, milestones } = resource.data;
  const activeIndex = progress >= 0.5 ? Math.round(progress) - 1 : undefined;
  const showroomPath =
    !showroom.isSuspended && showroom.slug
      ? `/showroom/${encodeURIComponent(showroom.slug)}`
      : undefined;
  const productPath =
    !showroom.isSuspended && product.id ? `/san-pham/${encodeURIComponent(product.id)}` : undefined;
  const productsPath =
    showroomPath && showroom.id
      ? `/san-pham?${new URLSearchParams({ showroomId: showroom.id })}`
      : undefined;
  const mapPath =
    showroomPath && showroom.latitude !== undefined && showroom.longitude !== undefined
      ? `/ban-do?${new URLSearchParams({ lat: String(showroom.latitude), lng: String(showroom.longitude), ...(showroom.id ? { showroomId: showroom.id } : {}) })}`
      : undefined;
  return (
    <>
      <ThemeStrip theme="lua" />
      <article className={`${pageWidth} grid gap-6`}>
        <header className="overflow-hidden rounded-card border border-paper-edge bg-paper-light">
          <ImageFrame
            image={showroom.coverImage}
            alt={showroom.name}
            priority
            variant="large"
            ratio="16/9"
            sizes="(min-width: 768px) 718px, (min-width: 640px) calc(100vw - 50px), calc(100vw - 34px)"
          />
          <div className="grid gap-3 p-4 sm:p-6">
            <p className="text-sm font-medium text-brand">Truy xuất nguồn gốc</p>
            <h1 className="break-words font-display text-3xl font-semibold">{showroom.name}</h1>
            {showroom.isSuspended && (
              <div>
                <StatusBadge label="Hộ đang tạm ngừng hoạt động" tone="warning" />
              </div>
            )}
            {showroom.storyExcerpt && (
              <p className="whitespace-pre-wrap break-words text-ink-muted">
                {/* API cắt đúng 300 ký tự (maxLength của storyExcerpt): thêm "…" để không trông như lỗi. */}
                {Array.from(showroom.storyExcerpt).length >= 300
                  ? `${showroom.storyExcerpt.trimEnd()}…`
                  : showroom.storyExcerpt}
              </p>
            )}
            {showroom.certificates.length > 0 && (
              <section aria-label="Chứng nhận của xưởng">
                <h2 className="font-semibold">Chứng nhận</h2>
                <ul className="mt-1 grid list-disc gap-1 pl-5 text-sm text-ink-muted">
                  {showroom.certificates.map((item, index) => (
                    <li key={index} className="break-words">
                      {[item.name, item.issuer, item.issuedYear].filter(Boolean).join(' · ')}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </header>
        <Card>
          <CardBody className={productColumns}>
            <ImageFrame
              image={product.thumbnail}
              alt={product.name}
              variant="thumb"
              ratio="4/3"
              fit="contain"
            />
            <div className="min-w-0">
              <h2 className="break-words text-xl font-semibold">
                {productPath ? (
                  <Link
                    to={productPath}
                    className="inline-flex min-h-touch min-w-0 max-w-full items-center text-brand underline underline-offset-4 [overflow-wrap:anywhere]"
                  >
                    <span className="min-w-0">{product.name}</span>
                  </Link>
                ) : (
                  product.name
                )}
              </h2>
              <dl className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 text-sm">
                <dt>Mã lô</dt>
                <dd className="break-words font-mono">{batch.code}</dd>
                <dt>Số lượng</dt>
                <dd>{formatThousands(batch.quantity)} chiếc</dd>
                <dt>Ngày bắt đầu</dt>
                <dd>{formatCalendarDate(batch.startDate)}</dd>
                <dt>Trạng thái</dt>
                <dd>
                  <StatusBadge kind="batch" status={batch.status} />
                </dd>
                {batch.completedDate && (
                  <>
                    <dt>Ngày hoàn thành</dt>
                    <dd>{formatCalendarDate(batch.completedDate)}</dd>
                  </>
                )}
              </dl>
              {batch.note && (
                <p className="mt-3 whitespace-pre-wrap break-words text-sm text-ink-muted">
                  {batch.note}
                </p>
              )}
              <div className="mt-4">
                <ShareBar
                  code={batch.code}
                  title={`${product.name} · ${showroom.name}`}
                  extra={<ShareCard trace={resource.data} />}
                />
              </div>
            </div>
          </CardBody>
        </Card>
        <section aria-labelledby="trace-timeline">
          <div className="mb-5">
            <Handscroll>
              <h2 id="trace-timeline" className="font-display text-2xl font-semibold">
                Nhật ký sản xuất
              </h2>
              <p className="mt-0.5 text-sm text-ink-muted">
                Từ cây tre đến chiếc quạt trong tay bạn
              </p>
            </Handscroll>
          </div>
          {milestones.length ? (
            <>
              <SummaryStrip milestones={milestones} />
              {/* Hộ chiếu chiếc quạt: quạt 3D dựng dần theo các mốc đã đọc; desktop đặt cạnh nhật ký. */}
              <div className="lg:-mx-32 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6">
                <TracePassport
                  milestones={milestones}
                  completed={batch.status === 'COMPLETED'}
                  progress={progress}
                  workshop={showroom.name}
                />
                <MilestoneTimeline
                  milestones={milestones}
                  itemRef={(index, element) => {
                    items.current[index] = element;
                  }}
                  activeIndex={activeIndex}
                  reveal
                  decorate={(milestone) => (
                    <InkVignette stageName={milestone.stageName} className="vc-qrink" />
                  )}
                  onOpenPhoto={(milestoneIndex, imageIndex) =>
                    setPhotoIndex((photos?.starts[milestoneIndex] ?? 0) + imageIndex)
                  }
                />
                {photos && (
                  <Lightbox
                    items={photos.items}
                    index={photoIndex}
                    onIndexChange={setPhotoIndex}
                    label={`Ảnh nhật ký sản xuất lô ${batch.code}`}
                  />
                )}
              </div>
              <div className="mt-6">
                <TraceSeal
                  batchCode={batch.code}
                  milestones={milestones}
                  completed={batch.status === 'COMPLETED'}
                  completedDate={batch.completedDate}
                  workshop={showroom.name}
                />
              </div>
              <div className="mt-4">
                <TraceCertificate
                  batch={batch}
                  productName={product.name}
                  workshop={showroom.name}
                  milestones={milestones}
                />
              </div>
            </>
          ) : (
            <EmptyState title="Lô đang được chuẩn bị" />
          )}
        </section>
        {(showroomPath || productsPath || mapPath) && (
          <nav aria-label="Khám phá xưởng" className="grid gap-2 sm:flex sm:flex-wrap">
            {showroomPath && <ButtonLink to={showroomPath}>Xem showroom</ButtonLink>}
            {productsPath && (
              <ButtonLink to={productsPath} variant="secondary">
                Sản phẩm khác của hộ
              </ButtonLink>
            )}
            {mapPath && (
              <ButtonLink to={mapPath} variant="secondary">
                Vị trí trên bản đồ
              </ButtonLink>
            )}
          </nav>
        )}
      </article>
    </>
  );
}
