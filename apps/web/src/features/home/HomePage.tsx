import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, type Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import { useAuth } from '../../shared/auth/AuthProvider';
import { homeFor } from '../../shared/auth/workspace';
import { formatCalendarDate, formatThousands } from '../../shared/lib/format';
import {
  ButtonLink,
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  ImageFrame,
  Skeleton,
  StatusBadge,
} from '../../shared/ui';
import { ProductCard } from '../prod/PublicProductListPage';
import { DirectoryCard } from '../show/ShowroomDirectoryPage';
import hero1024 from './assets/hero-1024.webp';
import hero640 from './assets/hero-640.webp';

const entrances = [
  ['/showroom', 'Danh bạ hộ'],
  ['/san-pham', 'Sản phẩm'],
  ['/ban-do', 'Bản đồ'],
  ['/san-yeu-cau', 'Sàn yêu cầu'],
  ['/tin-tuc', 'Tin tức'],
] as const;

function getHome(signal: AbortSignal) {
  return apiFetch<Schemas['HomeData']>('/home', { signal });
}

function HomeBlock({
  title,
  path,
  empty,
  load,
  children,
  grid,
}: {
  title: string;
  path: string;
  /** Without an empty message the block is optional (FR-SHOW-11 "BB" blank) and hidden when empty. */
  empty?: string;
  load: ReturnType<typeof useLoad<Schemas['HomeData']>>;
  children?: ReactNode[];
  grid: string;
}) {
  const { status } = load.resource;
  // One error banner for the whole page is shown above the blocks.
  if (status === 'error') return null;
  if (status === 'ready' && !children?.length && !empty) return null;
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-brand-dark sm:text-2xl">{title}</h2>
        <ButtonLink
          variant="ghost"
          to={path}
          aria-label={`Xem tất cả: ${title}`}
          className="shrink-0"
        >
          Xem tất cả
        </ButtonLink>
      </div>
      {status === 'loading' && (
        <div role="status" aria-label={`Đang tải: ${title}`} className={`grid gap-4 ${grid}`}>
          <Skeleton className="h-36" />
          <Skeleton className="hidden h-36 sm:block" />
        </div>
      )}
      {status === 'ready' &&
        (children?.length ? (
          <ul className={`grid gap-4 ${grid}`}>{children}</ul>
        ) : (
          <EmptyState title={empty ?? ''} />
        ))}
    </section>
  );
}

export default function HomePage() {
  const { user } = useAuth();
  const load = useLoad(getHome);
  const { resource, reload } = load;
  const data = resource.status === 'ready' ? resource.data : undefined;
  return (
    <div className="mx-auto w-full max-w-page space-y-8 px-4 py-6 sm:px-6 sm:py-10">
      <header className="relative isolate overflow-hidden rounded-card bg-brand-900 px-6 py-12 text-paper-light sm:px-12 sm:py-20">
        <img
          src={hero1024}
          srcSet={`${hero640} 640w, ${hero1024} 1024w`}
          sizes="(min-width: 1200px) 1152px, 100vw"
          width={1024}
          height={683}
          alt=""
          {...{ fetchpriority: 'high' }}
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        {/* Overlay keeps paper-light text ≥ 4.5:1 even over the white parts of the photo (NFR-14). */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-brand-900/75 sm:bg-transparent sm:bg-gradient-to-r sm:from-brand-900/90 sm:via-brand-900/75 sm:to-brand-900/30"
        />
        <h1 className="text-4xl font-bold text-paper-light sm:text-5xl">Làng quạt Chàng Sơn</h1>
        <p className="mt-4 max-w-xl leading-relaxed">
          Khám phá các hộ làm quạt, xem mẫu quạt thủ công và gửi yêu cầu báo giá cho đơn hàng sỉ.
        </p>
        {user && (
          <ButtonLink className="mt-5" variant="secondary" to={homeFor(user)}>
            Khu vực làm việc
          </ButtonLink>
        )}
      </header>
      <nav aria-label="Khám phá làng nghề" className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {entrances.map(([path, label]) => (
          <ButtonLink key={path} variant="secondary" to={path}>
            {label}
          </ButtonLink>
        ))}
      </nav>
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      <HomeBlock
        title="Hộ tiêu biểu"
        path="/showroom"
        empty="Chưa có hộ tiêu biểu"
        grid="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        load={load}
      >
        {data?.featuredShowrooms.map((showroom) => (
          <DirectoryCard key={showroom.id} showroom={showroom} headingLevel="h3" />
        ))}
      </HomeBlock>
      <HomeBlock
        title="Sản phẩm mới"
        path="/san-pham"
        empty="Chưa có sản phẩm mới"
        grid="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        load={load}
      >
        {data?.latestProducts.map((product) => (
          <ProductCard key={product.id} product={product} headingLevel="h3" />
        ))}
      </HomeBlock>
      <HomeBlock title="Tin mới" path="/tin-tuc" grid="grid-cols-1 sm:grid-cols-3" load={load}>
        {data?.news.map((item) => (
          <Card as="li" key={item.id} interactive>
            <Link className="block h-full min-h-touch" to={`/tin-tuc/${item.id}`}>
              <ImageFrame image={item.coverImage} alt="" variant="thumb" ratio="3/2" />
              <CardBody className="break-words">
                <h3 className="font-semibold text-brand-dark">{item.title}</h3>
                <p className="line-clamp-2 text-sm text-ink-muted">{item.excerpt}</p>
              </CardBody>
            </Link>
          </Card>
        ))}
      </HomeBlock>
      <HomeBlock
        title="Yêu cầu đang nhận báo giá"
        path="/san-yeu-cau"
        grid="grid-cols-1 md:grid-cols-3"
        load={load}
      >
        {data?.openRequests.map((item) => (
          <Card as="li" key={item.id} interactive>
            <Link className="block h-full min-h-touch" to={`/san-yeu-cau/${item.id}`}>
              <CardBody className="break-words">
                <h3 className="font-semibold text-brand-dark">{item.title}</h3>
                <div>
                  <StatusBadge kind="quoteRequest" status={item.status} />
                </div>
                {item.category && <p>{item.category.name}</p>}
                <p>Số lượng: {formatThousands(item.quantity)} chiếc</p>
                <p>
                  Hạn nhận báo giá:{' '}
                  <time dateTime={item.bidDeadline}>{formatCalendarDate(item.bidDeadline)}</time>
                </p>
              </CardBody>
            </Link>
          </Card>
        ))}
      </HomeBlock>
    </div>
  );
}
