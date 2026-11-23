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
  FanPattern,
  ImageFrame,
  Skeleton,
  StatusBadge,
} from '../../shared/ui';
import { ProductCard } from '../prod/PublicProductListPage';
import { DirectoryCard } from '../show/ShowroomDirectoryPage';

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
  grid = 'grid-cols-2 lg:grid-cols-4',
}: {
  title: string;
  path: string;
  empty: string;
  load: ReturnType<typeof useLoad<Schemas['HomeData']>>;
  children?: ReactNode[];
  grid?: string;
}) {
  const { resource, reload } = load;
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
      {resource.status === 'loading' && (
        <div role="status" aria-label={`Đang tải: ${title}`} className={`grid gap-3 ${grid}`}>
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      )}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' &&
        (children?.length ? (
          <ul className={`grid gap-3 sm:gap-4 ${grid}`}>{children}</ul>
        ) : (
          <EmptyState title={empty} />
        ))}
    </section>
  );
}

export default function HomePage() {
  const { user } = useAuth();
  const load = useLoad(getHome);
  const data = load.resource.status === 'ready' ? load.resource.data : undefined;
  return (
    <div className="mx-auto w-full max-w-page space-y-8 px-4 py-6 sm:px-6 sm:py-10">
      <header className="relative isolate overflow-hidden rounded-card bg-brand-dark px-6 py-12 text-paper-light sm:px-12 sm:py-20">
        <FanPattern density="sparse" opacity={0.15} className="-z-10" />
        <h1 className="text-4xl font-bold sm:text-5xl">Làng quạt Chàng Sơn</h1>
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
      <HomeBlock title="Hộ tiêu biểu" path="/showroom" empty="Chưa có hộ tiêu biểu" load={load}>
        {data?.featuredShowrooms.map((showroom) => (
          <DirectoryCard key={showroom.id} showroom={showroom} />
        ))}
      </HomeBlock>
      <HomeBlock title="Sản phẩm mới" path="/san-pham" empty="Chưa có sản phẩm mới" load={load}>
        {data?.latestProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </HomeBlock>
      <HomeBlock title="Tin mới" path="/tin-tuc" empty="Chưa có tin mới" load={load}>
        {data?.news.map((item) => (
          <Card as="li" key={item.id} interactive>
            <Link className="block h-full min-h-touch" to={`/tin-tuc/${item.id}`}>
              <ImageFrame image={item.coverImage} alt="" variant="thumb" ratio="1/1" />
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
        empty="Chưa có yêu cầu đang nhận báo giá"
        grid="grid-cols-1 lg:grid-cols-2"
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
