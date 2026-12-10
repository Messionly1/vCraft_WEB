import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, type Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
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
import { FanShowcase } from './fan3d/FanShowcase';
import { FanHero } from './fan/FanHero';
import { FanSteps, VillageStory } from './HomeStory';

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
        <h2 className="text-2xl font-semibold text-ink sm:text-3xl">{title}</h2>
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
  const load = useLoad(getHome);
  const { resource, reload } = load;
  const data = resource.status === 'ready' ? resource.data : undefined;
  return (
    <>
      <FanHero />
      <FanShowcase />
      <VillageStory />
      <FanSteps />
      <div className="mx-auto w-full max-w-page space-y-12 px-4 py-14 sm:px-6 sm:py-20">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-dark sm:text-sm">
            Chương 03 · Làng hôm nay
          </p>
          <p className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Các hộ, mẫu quạt và đơn hàng mới
          </p>
        </div>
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
    </>
  );
}
