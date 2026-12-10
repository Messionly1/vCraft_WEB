import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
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
  cn,
  EmptyState,
  ErrorBanner,
  ImageFrame,
  Skeleton,
  StatusBadge,
} from '../../shared/ui';
import { getShowroom, listCategories, listProcessStages, listShowrooms, showroomKey } from './api';
import { CategoryChips, StageBamboo } from './directory/DirectoryFilters';
import { OpenFlame } from './directory/OpenFlame';
import { pinsForCards } from './directory/directoryLogic';
import { ScrollPainting } from './directory/ScrollPainting';
import { linkClass, ShowroomSkeleton, ShowroomTags } from './showroomUi';
import { useShowroomLoad } from './useShowroomLoad';

// Leaflet stays out of the directory's first load: the map is fetched only when it will be shown.
const DirectoryMap = lazy(() => import('./directory/DirectoryMap'));

async function loadFilters(signal: AbortSignal) {
  const [categories, stages] = await Promise.all([
    listCategories(signal),
    listProcessStages(signal),
  ]);
  return { categories: categories.items, stages: stages.items };
}

function loadPins(signal: AbortSignal) {
  type Pins = operations['listMapWorkshops']['responses'][200]['content']['application/json'];
  return apiFetch<Pins>('/map/workshops', { signal });
}

function useMedia(query: string) {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return matches;
}

export function DirectoryCard({
  showroom,
  headingLevel: Heading = 'h2',
  open,
  active,
  flash,
  onHover,
}: {
  showroom: Schemas['ShowroomCard'];
  /** Card titles sit one level under the section title of the page that lists them. */
  headingLevel?: 'h2' | 'h3';
  /** Workshop open right now (from the map data): shows the flame badge. */
  open?: boolean;
  /** Its pin is hovered on the map. */
  active?: boolean;
  /** Its pin was just clicked: glow for a moment. */
  flash?: boolean;
  onHover?: (id: string | undefined) => void;
}) {
  const to = `/showroom/${encodeURIComponent(showroom.slug)}`;
  const opening = useViewTransitionState(to);
  const prefetch = usePrefetch(to, () =>
    warm(showroomKey(showroom.slug), () => getShowroom(showroom.slug)),
  );
  return (
    <Card
      as="li"
      interactive
      id={`showroom-card-${showroom.id}`}
      className={cn('overflow-visible', active && 'vc-card-active', flash && 'vc-card-flash')}
      onPointerEnter={onHover && (() => onHover(showroom.id))}
      onPointerLeave={onHover && (() => onHover(undefined))}
      onFocus={onHover && (() => onHover(showroom.id))}
      onBlur={onHover && (() => onHover(undefined))}
    >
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

const switchClass =
  'inline-flex min-h-touch items-center gap-2 rounded-pill px-4 text-sm font-semibold transition-colors duration-fast';

export default function ShowroomDirectoryPage() {
  const [params, setParams] = useSearchParams();
  const categoryId = params.get('categoryId')?.toLowerCase() || undefined;
  const stageId = params.get('stageId')?.toLowerCase() || undefined;
  const pageValue = Number(params.get('page'));
  const page = Number.isSafeInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const scrollView = params.get('view') === 'cuon';

  const filters = useShowroomLoad(loadFilters);
  const loadDirectory = useCallback(
    (signal: AbortSignal) => listShowrooms({ categoryId, stageId, page }, signal),
    [categoryId, stageId, page],
  );
  const directory = useShowroomLoad(loadDirectory);
  const data = directory.result?.data;
  const pageCount = data ? Math.max(1, Math.ceil(data.meta.total / data.meta.pageSize)) : 1;

  // One map request per page view: pins for the side map and the "open now" flames. Failure is silent.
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

  const wide = useMedia('(min-width: 1024px)');
  const [mapToggled, setMapToggled] = useState(false);
  const showMap = !scrollView && pins.size > 0 && (wide || mapToggled);
  const [activeId, setActiveId] = useState<string>();
  const [flashId, setFlashId] = useState<string>();

  function pickFromMap(id: string) {
    const card = document.getElementById(`showroom-card-${id}`);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    setFlashId(undefined);
    requestAnimationFrame(() => setFlashId(id));
  }
  useEffect(() => {
    if (!flashId) return;
    const timer = window.setTimeout(() => setFlashId(undefined), 1600);
    return () => window.clearTimeout(timer);
  }, [flashId]);

  function filterBy(key: 'categoryId' | 'stageId', value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next);
  }

  function setView(scroll: boolean) {
    const next = new URLSearchParams(params);
    if (scroll) next.set('view', 'cuon');
    else next.delete('view');
    setParams(next, { replace: true });
  }

  function pageLink(target: number) {
    const next = new URLSearchParams(params);
    if (target === 1) next.delete('page');
    else next.set('page', String(target));
    return { search: next.toString() };
  }

  const validCategory =
    !categoryId || filters.result?.data?.categories.some(({ id }) => id === categoryId);
  const validStage = !stageId || filters.result?.data?.stages.some(({ id }) => id === stageId);

  return (
    <section className="mx-auto max-w-page space-y-6 px-4 py-8 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent-dark">
            Làng quạt Chàng Sơn
          </p>
          <h1 className="mt-1 text-3xl font-bold text-brand-dark sm:text-4xl">Danh bạ hộ làm nghề</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Cách xem"
            className="inline-flex rounded-pill border border-paper-edge bg-paper-light p-1"
          >
            <button
              type="button"
              aria-pressed={!scrollView}
              onClick={() => setView(false)}
              className={cn(switchClass, !scrollView ? 'bg-ink text-paper-light' : 'text-ink')}
            >
              Lưới
            </button>
            <button
              type="button"
              aria-pressed={scrollView}
              onClick={() => setView(true)}
              className={cn(switchClass, scrollView ? 'bg-ink text-paper-light' : 'text-ink')}
            >
              Tranh cuộn
            </button>
          </div>
          {!wide && !scrollView && pins.size > 0 && (
            <button
              type="button"
              aria-expanded={mapToggled}
              aria-controls="directory-map"
              onClick={() => setMapToggled((on) => !on)}
              className={cn(switchClass, 'border border-paper-edge bg-paper-light text-ink')}
            >
              {mapToggled ? 'Ẩn bản đồ' : 'Xem bản đồ'}
            </button>
          )}
        </div>
      </div>

      {filters.result?.data && (
        <div className="grid gap-5 rounded-card border border-paper-edge bg-paper-light p-4 sm:p-6">
          <div className="grid gap-2">
            <p className="text-sm font-semibold text-brand-dark">Danh mục</p>
            <CategoryChips
              options={filters.result.data.categories}
              value={validCategory ? categoryId : undefined}
              onChange={(value) => filterBy('categoryId', value)}
            />
          </div>
          <div className="grid gap-2">
            <p className="text-sm font-semibold text-brand-dark">Công đoạn</p>
            <StageBamboo
              options={filters.result.data.stages}
              value={validStage ? stageId : undefined}
              onChange={(value) => filterBy('stageId', value)}
            />
          </div>
          {(!validCategory || !validStage) && (
            <p className="text-sm text-warning">
              Bộ lọc trong đường dẫn không hợp lệ.{' '}
              <Link to="/showroom" className={linkClass}>
                Xóa bộ lọc
              </Link>
            </p>
          )}
        </div>
      )}
      {!filters.result && (
        <div
          role="status"
          aria-label="Đang tải bộ lọc"
          className="grid gap-4 rounded-card border border-paper-edge bg-paper-light p-4 sm:p-6"
        >
          <Skeleton className="h-11 w-2/3" />
          <Skeleton className="mx-auto h-40 w-full max-w-md" />
        </div>
      )}
      {filters.result && 'error' in filters.result && (
        <ErrorBanner
          title="Không tải được bộ lọc"
          error={
            filters.result.error instanceof ApiError
              ? filters.result.error.message
              : 'Vui lòng thử lại sau.'
          }
          onRetry={filters.retry}
        />
      )}
      {!directory.result && <ShowroomSkeleton />}
      {directory.result && 'error' in directory.result && (
        <ErrorBanner
          title="Không tải được danh bạ hộ"
          error={
            directory.result.error instanceof ApiError
              ? directory.result.error.message
              : 'Vui lòng thử lại sau.'
          }
          onRetry={directory.retry}
          action={
            (categoryId || stageId) && (
              <Link to="/showroom" className={linkClass}>
                Xóa bộ lọc
              </Link>
            )
          }
        />
      )}
      {data &&
        (data.items.length ? (
          scrollView ? (
            <ScrollPainting
              showrooms={data.items}
              openIds={openIds}
              activeId={activeId}
              onHover={setActiveId}
            />
          ) : (
            <div
              className={cn(
                'grid gap-6',
                showMap && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]',
              )}
            >
              {showMap && (
                <div
                  id="directory-map"
                  className="h-[60vh] lg:sticky lg:top-24 lg:order-2 lg:h-[calc(100vh-8rem)]"
                >
                  <Suspense fallback={<Skeleton className="h-full w-full rounded-card" />}>
                    <DirectoryMap
                      pins={[...pins.values()]}
                      openIds={openIds}
                      activeId={activeId}
                      onPick={pickFromMap}
                      onHover={setActiveId}
                    />
                  </Suspense>
                </div>
              )}
              <ul
                className={cn(
                  'grid grid-cols-1 content-start gap-4 sm:grid-cols-2',
                  showMap ? 'xl:grid-cols-3' : 'md:grid-cols-3 lg:grid-cols-4',
                )}
              >
                {data.items.map((showroom) => (
                  <DirectoryCard
                    key={showroom.id}
                    showroom={showroom}
                    open={openIds.has(showroom.id)}
                    active={activeId === showroom.id}
                    flash={flashId === showroom.id}
                    onHover={pins.has(showroom.id) ? setActiveId : undefined}
                  />
                ))}
              </ul>
            </div>
          )
        ) : (
          <EmptyState
            title="Không có showroom phù hợp"
            description={
              categoryId || stageId
                ? 'Thử chọn danh mục hoặc công đoạn khác.'
                : 'Danh bạ chưa có hộ làm nghề để hiển thị.'
            }
            action={
              (categoryId || stageId) && (
                <Link to="/showroom" className={linkClass}>
                  Xóa bộ lọc
                </Link>
              )
            }
          />
        ))}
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
  );
}
