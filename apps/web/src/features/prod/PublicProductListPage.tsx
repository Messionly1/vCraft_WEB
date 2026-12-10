import { useCallback, useEffect, useRef, type FormEvent } from 'react';
import { Link, useSearchParams, useViewTransitionState } from 'react-router-dom';
import { ApiError, type Schemas } from '../../shared/api/client';
import { fieldErrors } from '../../shared/api/formErrors';
import { useLoad } from '../../shared/api/useLoad';
import { formatVnd } from '../../shared/lib/format';
import { usePrefetch, warm } from '../../shared/lib/prefetch';
import { mediaName, mediaStyle, type MediaHandoff } from '../../shared/lib/viewTransition';
import {
  Button,
  ButtonLink,
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  FormField,
  ImageFrame,
  Input,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  SkeletonGrid,
  SkeletonText,
} from '../../shared/ui';
import { getProduct, listCategories, listProducts, productKey } from './api';
import {
  buildProductParams,
  isProductSearchTooShort,
  parseProductFilters,
  parseProductSort,
  type ProductFilters,
} from './publicProductFilters';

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
  const { resource, reload } = useLoad(loadProducts);
  const { resource: categories, reload: reloadCategories } = useLoad(listCategories);
  const categoryItems = categories.status === 'ready' ? categories.data.items : [];
  const results = resource.status === 'ready' ? resource.data : null;
  const showroomName = results?.items.find((item) => item.showroom.id === showroomId)?.showroom
    .name;
  const error = resource.status === 'error' ? resource.error : undefined;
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
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-4 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader title="Sản phẩm" className="pb-0" />
      <Card padded>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <form noValidate role="search" onSubmit={submitSearch} className="min-w-0 md:col-span-2">
            <FormField
              label="Tìm theo tên sản phẩm"
              error={searchError ? (fieldErrors(error).q ?? error.message) : undefined}
              hint={shortSearch && <span role="status">Nhập ít nhất 2 ký tự để tìm kiếm.</span>}
            >
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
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
                <option value="">Tất cả phân loại</option>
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
                  <span className="min-w-0 break-words text-sm text-ink-muted">{showroomName}</span>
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
            <ul className={grid}>
              {results.items.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={index < ABOVE_FOLD_CARDS}
                />
              ))}
            </ul>
          )}
          <Pagination meta={results.meta} />
        </>
      )}
    </section>
  );
}
