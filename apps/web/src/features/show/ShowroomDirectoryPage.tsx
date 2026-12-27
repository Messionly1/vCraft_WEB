import { useCallback, useMemo } from 'react';
import { Link, useSearchParams, useViewTransitionState } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { ApiError, apiFetch } from '../../shared/api/client';
import type { operations } from '../../shared/api/types.gen';
import { useLoad } from '../../shared/api/useLoad';
import { isOpenNow } from '../../shared/lib/openingHours';
import { usePrefetch, warm } from '../../shared/lib/prefetch';
import { mediaName, mediaStyle, type MediaHandoff } from '../../shared/lib/viewTransition';
import {
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  ImageFrame,
  Skeleton,
  StatusBadge,
} from '../../shared/ui';
import { getShowroom, listCategories, listProcessStages, listShowrooms, showroomKey } from './api';
import { OpenFlame } from './directory/OpenFlame';
import { pinsForCards } from './directory/directoryLogic';
import { MarketFilters, MarketStreet } from './directory/MarketStreet';
import { linkClass, ShowroomTags } from './showroomUi';
import { useShowroomLoad } from './useShowroomLoad';
import { ThemedHero } from '../../shared/ui/themes/ThemedHero';

async function loadFilters(signal: AbortSignal) {
  const [categories, stages] = await Promise.all([
    listCategories(signal),
    listProcessStages(signal),
  ]);
  return { categories: categories.items, stages: stages.items };
}

/** Opening hours of the workshops, for the lit lanterns and today's hours. Failure is silent. */
function loadPins(signal: AbortSignal) {
  type Pins = operations['listMapWorkshops']['responses'][200]['content']['application/json'];
  return apiFetch<Pins>('/map/workshops', { signal });
}

export function DirectoryCard({
  showroom,
  headingLevel: Heading = 'h2',
  open,
}: {
  showroom: Schemas['ShowroomCard'];
  /** Card titles sit one level under the section title of the page that lists them. */
  headingLevel?: 'h2' | 'h3';
  /** Workshop open right now (from the map data): shows the flame badge. */
  open?: boolean;
}) {
  const to = `/showroom/${encodeURIComponent(showroom.slug)}`;
  const opening = useViewTransitionState(to);
  const prefetch = usePrefetch(to, () =>
    warm(showroomKey(showroom.slug), () => getShowroom(showroom.slug)),
  );
  return (
    <Card as="li" interactive className="overflow-visible">
      <Link
        to={to}
        {...prefetch}
        viewTransition
        state={{ media: showroom.coverImage } satisfies MediaHandoff}
        className="group block h-full min-h-touch overflow-hidden rounded-card"
      >
        <div
          className="relative"
          style={mediaStyle(opening && mediaName('showroom', showroom.slug))}
        >
          <ImageFrame image={showroom.coverImage} alt={showroom.name} variant="thumb" ratio="1/1" />
          {open && <OpenFlame className="absolute left-2 top-2 shadow-card" />}
        </div>
        <CardBody>
          <Heading
            className="line-clamp-2 break-words text-lg font-semibold leading-tight text-brand-dark group-hover:underline"
            title={showroom.name}
          >
            {showroom.name}
          </Heading>
          <ShowroomTags categories={showroom.categories} stages={showroom.stages} compact />
          <div>
            <StatusBadge
              label={
                showroom.acceptsVisitors ? 'Có nhận khách tham quan' : 'Không nhận khách tham quan'
              }
              tone={showroom.acceptsVisitors ? 'success' : 'neutral'}
            />
          </div>
        </CardBody>
      </Link>
    </Card>
  );
}

export default function ShowroomDirectoryPage() {
  const [params, setParams] = useSearchParams();
  const categoryId = params.get('categoryId')?.toLowerCase() || undefined;
  const stageId = params.get('stageId')?.toLowerCase() || undefined;
  const pageValue = Number(params.get('page'));
  const page = Number.isSafeInteger(pageValue) && pageValue > 0 ? pageValue : 1;

  const filters = useShowroomLoad(loadFilters);
  const loadDirectory = useCallback(
    (signal: AbortSignal) => listShowrooms({ categoryId, stageId, page }, signal),
    [categoryId, stageId, page],
  );
  const directory = useShowroomLoad(loadDirectory, ['/showrooms', { categoryId, stageId, page }]);
  const data = directory.result?.data;
  const pageCount = data ? Math.max(1, Math.ceil(data.meta.total / data.meta.pageSize)) : 1;

  const pinsLoad = useLoad(loadPins);
  const allPins = pinsLoad.resource.status === 'ready' ? pinsLoad.resource.data.items : undefined;
  const cards = useMemo(() => data?.items ?? [], [data]);
  const pins = useMemo(() => pinsForCards(cards, allPins), [cards, allPins]);
  const openIds = useMemo(() => {
    const now = new Date();
    return new Set(
      [...pins.values()]
        .filter((pin) => isOpenNow(pin.openingHours, now))
        .map((pin) => pin.showroomId),
    );
  }, [pins]);

  function filterBy(key: 'categoryId' | 'stageId', value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next);
  }

  function pageLink(target: number) {
    const next = new URLSearchParams(params);
    if (target === 1) next.delete('page');
    else next.set('page', String(target));
    return { search: next.toString() };
  }

  const options = filters.result?.data;
  const category = options?.categories.find(({ id }) => id === categoryId);
  const stage = options?.stages.find(({ id }) => id === stageId);
  const invalidFilter = Boolean(options && ((categoryId && !category) || (stageId && !stage)));
  const filtered = Boolean(categoryId || stageId);
  const clearLink = (
    <Link to="/showroom" className={linkClass}>
      Xóa bộ lọc
    </Link>
  );

  return (
    <>
      <ThemedHero
        theme="sonmai"
        compact
        kicker="Làng quạt Chàng Sơn · Danh bạ"
        title="Hộ làm nghề"
        tagline="Mỗi nếp nhà là một gian trưng bày"
        stamp="Chàng Sơn"
        lead="Đi dọc phố nghề, ghé từng hộ để xem quạt, xem lô hàng và công đoạn họ làm."
      />
      <section className="mx-auto max-w-page space-y-6 px-4 pb-8 pt-2 sm:pb-12">
        <MarketStreet
          showrooms={cards}
          pins={pins}
          openIds={openIds}
          total={data?.meta.total}
          category={category?.name}
          stage={stage?.name}
          filters={
            options ? (
              <MarketFilters
                categories={options.categories}
                stages={options.stages}
                categoryId={category?.id}
                stageId={stage?.id}
                onChange={filterBy}
              />
            ) : filters.result && 'error' in filters.result ? (
              <ErrorBanner
                title="Không tải được bộ lọc"
                error={
                  filters.result.error instanceof ApiError
                    ? filters.result.error.message
                    : 'Vui lòng thử lại sau.'
                }
                onRetry={filters.retry}
              />
            ) : null
          }
          notice={
            invalidFilter && (
              <p className="text-sm text-warning">
                Bộ lọc trong đường dẫn không hợp lệ. {clearLink}
              </p>
            )
          }
        >
          {!directory.result && (
            <div role="status" aria-label="Đang tải danh bạ hộ" className="vc-market-street">
              {[0, 1, 2].map((slot) => (
                <div key={slot} className="px-[0.9rem]">
                  <Skeleton className="h-[21rem] w-full rounded-card" />
                </div>
              ))}
            </div>
          )}
          {directory.result && 'error' in directory.result && (
            <ErrorBanner
              title="Không tải được danh bạ hộ"
              error={
                directory.result.error instanceof ApiError
                  ? directory.result.error.message
                  : 'Vui lòng thử lại sau.'
              }
              onRetry={directory.retry}
              action={filtered && clearLink}
            />
          )}
          {data && data.items.length === 0 && (
            <EmptyState
              title="Chưa có gian hàng phù hợp"
              description={
                filtered
                  ? 'Thử chọn loại quạt hoặc công đoạn khác.'
                  : 'Danh bạ chưa có hộ làm nghề để hiển thị.'
              }
              action={filtered && clearLink}
            />
          )}
        </MarketStreet>

        {data && (pageCount > 1 || page > 1) && (
          <nav
            aria-label="Phân trang danh bạ"
            className="flex flex-wrap items-center justify-center gap-4 text-sm"
          >
            {page > 1 && (
              <Link className={linkClass} to={pageLink(Math.min(page - 1, pageCount))}>
                Trang trước
              </Link>
            )}
            {page <= pageCount && (
              <span aria-current="page" className="min-h-touch content-center break-all">
                Trang {page} / {pageCount}
              </span>
            )}
            {page < pageCount && (
              <Link className={linkClass} to={pageLink(page + 1)}>
                Trang sau
              </Link>
            )}
          </nav>
        )}
      </section>
    </>
  );
}
