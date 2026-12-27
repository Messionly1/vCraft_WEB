import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { Link, useSearchParams, useViewTransitionState } from 'react-router-dom';
import { ApiError, type Schemas } from '../../shared/api/client';
import { fieldErrors } from '../../shared/api/formErrors';
import { useLoad } from '../../shared/api/useLoad';
import { formatVnd } from '../../shared/lib/format';
import { usePrefetch, warm } from '../../shared/lib/prefetch';
import {
  mediaName,
  mediaStyle,
  supportsViewTransitions,
  type MediaHandoff,
} from '../../shared/lib/viewTransition';
import {
  Button,
  ButtonLink,
  Card,
  cn,
  CardBody,
  EmptyState,
  ErrorBanner,
  FormField,
  ImageFrame,
  Input,
  Pagination,
  Select,
  Skeleton,
  SkeletonGrid,
  SkeletonText,
} from '../../shared/ui';
import { getProduct, listCategories, listProducts, productKey } from './api';
import { ThemedHero } from '../../shared/ui/themes/ThemedHero';
import {
  buildProductParams,
  isProductSearchTooShort,
  parseProductFilters,
  parseProductSort,
  type ProductFilters,
} from './publicProductFilters';
import { FanWall, FeaturedFan, WallPalette } from './wall/FanWall';
import { SampleBookDock } from './wall/SampleBook';
import { loadSwatch, sortByColour, type Swatch } from './wall/swatch';

const path = '/san-pham';
const grid = 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-4';
const metadata = 'line-clamp-2 text-sm leading-5 text-ink-muted';
/** First card is the LCP at 360 px (1 column); the 2nd covers wider rows without competing much. */
const ABOVE_FOLD_CARDS = 2;

export function ProductCard({
  product,
  headingLevel: Heading = 'h2',
  priority = false,
}: {
  product: Schemas['ProductCard'];
  /** Card titles sit one level under the section title of the page that lists them. */
  headingLevel?: 'h2' | 'h3';
  /** First cards of a page are above the fold: load their thumbnail at once (LCP). */
  priority?: boolean;
}) {
  const to = `${path}/${encodeURIComponent(product.id)}`;
  const opening = useViewTransitionState(to);
  const prefetch = usePrefetch(to, () =>
    warm(productKey(product.id), () => getProduct(product.id)),
  );
  return (
    <Card as="li" interactive className="min-w-0 overflow-visible">
      <Link
        to={to}
        {...prefetch}
        viewTransition
        state={{ media: product.thumbnail } satisfies MediaHandoff}
        className="block h-full min-h-touch overflow-hidden rounded-card"
      >
        <div style={mediaStyle(opening && mediaName('product', product.id))}>
          <ImageFrame
            image={product.thumbnail}
            alt={product.name}
            variant="thumb"
            ratio="1/1"
            fit="contain"
            priority={priority}
          />
        </div>
        <CardBody className="break-words sm:!p-3">
          <Heading className="line-clamp-2 text-base font-semibold leading-5" title={product.name}>
            {product.name}
          </Heading>
          <p className="text-sm leading-5 text-ink-muted">
            Giá tham khảo <strong className="text-ink">{formatVnd(product.referencePrice)}</strong>
          </p>
          {product.category && (
            <p className={metadata} title={product.category.name}>
              {product.category.name}
            </p>
          )}
          <p className={metadata} title={product.showroom.name}>
            {product.showroom.name}
          </p>
        </CardBody>
      </Link>
    </Card>
  );
}

type View = 'wall' | 'grid';
const VIEW_KEY = 'vcraft:prod-view';

function readView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === 'grid' ? 'grid' : 'wall';
  } catch {
    return 'wall';
  }
}

/** Run a DOM update as a View Transition (items glide to their new place) when the browser can. */
function glide(root: HTMLElement | null, update: () => void) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!root || reduce || !supportsViewTransitions()) {
    update();
    return;
  }
  root.classList.add('is-sorting');
  const transition = document.startViewTransition(() => flushSync(update));
  void transition.finished.finally(() => root.classList.remove('is-sorting'));
}

async function swatchesFor(items: Schemas['ProductCard'][]) {
  const pairs = await Promise.all(
    items.map(
      async (p) => [p.id, p.thumbnail ? await loadSwatch(p.thumbnail.urls.thumb) : null] as const,
    ),
  );
  return new Map<string, Swatch | null>(pairs);
}

const toggleClass = (active: boolean) =>
  cn(
    'min-h-touch rounded-pill px-4 text-sm font-medium motion-safe:transition-colors motion-safe:duration-fast',
    active ? 'bg-brand text-white' : 'text-ink hover:bg-brand-50',
  );

export default function PublicProductListPage() {
  const [params, setParams] = useSearchParams();
  const filters = parseProductFilters(params);
  const { categoryId, showroomId, q, sort, page } = filters;
  const searchInput = useRef<HTMLInputElement>(null);
  const shortSearch = isProductSearchTooShort(q);

  useEffect(() => {
    if (searchInput.current) searchInput.current.value = q ?? '';
  }, [q]);

  const loadProducts = useCallback(
    (signal: AbortSignal) =>
      shortSearch
        ? Promise.resolve(null)
        : listProducts({ categoryId, showroomId, q, sort, page }, signal),
    [categoryId, showroomId, q, sort, page, shortSearch],
  );
  const { resource, reload } = useLoad(loadProducts, {
    prefetched: shortSearch ? undefined : ['/products', { categoryId, showroomId, q, sort, page }],
  });
  const { resource: categories, reload: reloadCategories } = useLoad(listCategories);
  const [view, setView] = useState<View>(readView);
  const [colourOn, setColourOn] = useState(false);
  const [mixing, setMixing] = useState(false);
  const [swatches, setSwatches] = useState<ReadonlyMap<string, Swatch | null>>(new Map());
  const wall = useRef<HTMLDivElement>(null);
  const categoryItems = categories.status === 'ready' ? categories.data.items : [];
  const results = resource.status === 'ready' ? resource.data : null;
  const showroomName = results?.items.find((item) => item.showroom.id === showroomId)?.showroom
    .name;
  const error = resource.status === 'error' ? resource.error : undefined;
  const items = results?.items;

  // A new page while sorted by colour: read the new photos, keep the colour order.
  useEffect(() => {
    if (!colourOn || !items || items.every((p) => swatches.has(p.id))) return;
    let live = true;
    void swatchesFor(items).then((map) => live && setSwatches(map));
    return () => {
      live = false;
    };
  }, [colourOn, items, swatches]);

  function chooseView(next: View) {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // Storage off: the choice lasts for this visit.
    }
  }

  async function toggleColour() {
    if (colourOn) {
      glide(wall.current, () => setColourOn(false));
      return;
    }
    if (!items) return;
    setMixing(true);
    const map = await swatchesFor(items);
    setMixing(false);
    glide(wall.current, () => {
      setSwatches(map);
      setColourOn(true);
    });
  }

  const shown = items && colourOn ? sortByColour(items, (p) => swatches.get(p.id)) : items;
  const featured =
    view === 'wall' &&
    !colourOn &&
    page === 1 &&
    !q &&
    !categoryId &&
    !showroomId &&
    sort === 'newest' &&
    shown &&
    shown.length > 4
      ? shown[0]
      : undefined;
  const onWall = featured ? shown?.slice(1) : shown;
  const palette = colourOn
    ? (shown ?? []).flatMap((p) => {
        const css = swatches.get(p.id)?.css;
        return css ? [css] : [];
      })
    : [];
  const searchError = error instanceof ApiError && error.code === 'ERR-PROD-01';

  function updateFilters(changes: Partial<Omit<ProductFilters, 'page'>>) {
    setParams(buildProductParams({ ...filters, ...changes, page: 1 }));
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = searchInput.current;
    if (!input) return;
    const keyword = input.value.trim();
    input.value = keyword;
    if (keyword === (q ?? '') && page === 1) {
      if (resource.status === 'error') reload();
      return;
    }
    updateFilters({ q: keyword || undefined });
  }

  return (
    <>
      <ThemedHero
        theme="lua"
        compact
        kicker="Làng quạt Chàng Sơn · Bộ sưu tập"
        title="Sản phẩm"
        tagline="Nan tre chuốt mỏng, giấy lụa vẽ tay"
        stamp="Chàng Sơn"
        lead="Xem quạt của các hộ trong làng, so giá tham khảo rồi gửi yêu cầu đặt làm sỉ."
      />
      <section className="mx-auto grid w-full max-w-page min-w-0 gap-4 px-4 pb-6 pt-2 sm:px-6 sm:pb-8">
        <Card padded>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <form noValidate role="search" onSubmit={submitSearch} className="col-span-2 min-w-0">
              <FormField
                label="Tìm theo tên sản phẩm"
                error={searchError ? (fieldErrors(error).q ?? error.message) : undefined}
                hint={shortSearch && <span role="status">Nhập ít nhất 2 ký tự để tìm kiếm.</span>}
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <Input ref={searchInput} name="q" type="search" defaultValue={q ?? ''} />
                  <Button type="submit">Tìm kiếm</Button>
                </div>
              </FormField>
            </form>
            <FormField label="Phân loại" className="min-w-0">
              {categories.status === 'loading' ? (
                <Skeleton className="min-h-touch" />
              ) : (
                <Select
                  value={categoryId}
                  disabled={categories.status !== 'ready'}
                  onChange={(event) => updateFilters({ categoryId: event.target.value })}
                >
                  <option value="">Tất cả</option>
                  {categories.status === 'ready' && categoryItems.length === 0 && (
                    <option disabled>Chưa có phân loại</option>
                  )}
                  {categoryId && !categoryItems.some((item) => item.id === categoryId) && (
                    <option value={categoryId}>Phân loại đã chọn</option>
                  )}
                  {categoryItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
            <FormField label="Sắp xếp" className="min-w-0">
              <Select
                value={sort}
                onChange={(event) => updateFilters({ sort: parseProductSort(event.target.value) })}
              >
                <option value="newest">Mới nhất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
              </Select>
            </FormField>
          </div>
          {(showroomId || q !== undefined) && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {q !== undefined && (
                <Button
                  variant="secondary"
                  className="rounded-pill"
                  onClick={() => updateFilters({ q: undefined })}
                >
                  Xóa từ khóa
                </Button>
              )}
              {showroomId && (
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  {showroomName && (
                    <span className="min-w-0 break-words text-sm text-ink-muted">
                      {showroomName}
                    </span>
                  )}
                  <Button
                    variant="secondary"
                    className="rounded-pill"
                    onClick={() => updateFilters({ showroomId: '' })}
                  >
                    Bỏ lọc hộ
                  </Button>
                </div>
              )}
            </div>
          )}
        </Card>
        {categories.status === 'error' && (
          <ErrorBanner
            title="Không tải được phân loại"
            error={categories.error}
            onRetry={reloadCategories}
          />
        )}
        {!shortSearch && resource.status === 'loading' && (
          <SkeletonGrid className={grid} mediaClassName="aspect-square">
            <SkeletonText lines={4} />
          </SkeletonGrid>
        )}
        {resource.status === 'error' && !searchError && (
          <ErrorBanner error={error} onRetry={reload} />
        )}
        {results && (
          <>
            {results.items.length === 0 ? (
              <EmptyState
                title="Không tìm thấy sản phẩm phù hợp"
                description="Thử đổi từ khóa hoặc điều chỉnh bộ lọc."
                action={<ButtonLink to={path}>Xóa bộ lọc</ButtonLink>}
              />
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    role="group"
                    aria-label="Kiểu trưng bày"
                    className="flex rounded-pill border border-paper-edge bg-paper-light p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={view === 'wall'}
                      className={toggleClass(view === 'wall')}
                      onClick={() => chooseView('wall')}
                    >
                      Tường quạt
                    </button>
                    <button
                      type="button"
                      aria-pressed={view === 'grid'}
                      className={toggleClass(view === 'grid')}
                      onClick={() => chooseView('grid')}
                    >
                      Lưới
                    </button>
                  </div>
                  <Button
                    variant={colourOn ? 'primary' : 'secondary'}
                    className="rounded-pill"
                    aria-pressed={colourOn}
                    loading={mixing}
                    onClick={() => void toggleColour()}
                    title="Xếp các sản phẩm của trang này thành dải màu"
                  >
                    <span aria-hidden="true" className="vc-rainbow-dot" />
                    {colourOn ? 'Bỏ xếp theo màu' : 'Xếp theo màu'}
                  </Button>
                </div>
                {colourOn && <WallPalette colours={palette} />}
                {featured && <FeaturedFan product={featured} />}
                {view === 'wall' ? (
                  <FanWall
                    products={onWall ?? []}
                    swatches={colourOn ? swatches : undefined}
                    priorityCount={featured ? 0 : ABOVE_FOLD_CARDS}
                    wallRef={wall}
                  />
                ) : (
                  <div ref={wall} className="vc-grid-host">
                    <ul className={grid}>
                      {(shown ?? []).map((product, index) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          priority={index < ABOVE_FOLD_CARDS}
                        />
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
            <Pagination meta={results.meta} />
          </>
        )}
        <SampleBookDock />
      </section>
    </>
  );
}
