import { useCallback } from 'react';
import { Link, useSearchParams, useViewTransitionState } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { ApiError } from '../../shared/api/client';
import { usePrefetch, warm } from '../../shared/lib/prefetch';
import { mediaName, mediaStyle, type MediaHandoff } from '../../shared/lib/viewTransition';
import {
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  ImageFrame,
  Select,
  Skeleton,
  StatusBadge,
} from '../../shared/ui';
import { getShowroom, listCategories, listProcessStages, listShowrooms, showroomKey } from './api';
import { gridClass, linkClass, ShowroomSkeleton, ShowroomTags } from './showroomUi';
import { useShowroomLoad } from './useShowroomLoad';

async function loadFilters(signal: AbortSignal) {
  const [categories, stages] = await Promise.all([
    listCategories(signal),
    listProcessStages(signal),
  ]);
  return { categories: categories.items, stages: stages.items };
}

export function DirectoryCard({
  showroom,
  headingLevel: Heading = 'h2',
}: {
  showroom: Schemas['ShowroomCard'];
  /** Card titles sit one level under the section title of the page that lists them. */
  headingLevel?: 'h2' | 'h3';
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
        <div style={mediaStyle(opening && mediaName('showroom', showroom.slug))}>
          <ImageFrame image={showroom.coverImage} alt={showroom.name} variant="thumb" ratio="1/1" />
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

function DirectoryFilter({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value?: string;
  options: { id: string; name: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm font-semibold text-brand-dark">
      {label}
      <Select
        className="font-normal"
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Tất cả</option>
        {options.length === 0 && <option disabled>Chưa có lựa chọn</option>}
        {value && !options.some(({ id }) => id === value) && (
          <option value={value}>Không hợp lệ</option>
        )}
        {options.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </Select>
    </label>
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
  const directory = useShowroomLoad(loadDirectory);
  const data = directory.result?.data;
  const pageCount = data ? Math.max(1, Math.ceil(data.meta.total / data.meta.pageSize)) : 1;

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

  return (
    <section className="mx-auto max-w-page space-y-6 px-4 py-8 sm:py-12">
      <h1 className="text-3xl font-bold text-brand-dark sm:text-4xl">Danh bạ hộ làm nghề</h1>
      {filters.result?.data && (
        <div className="grid gap-3 rounded-card border border-paper-edge bg-paper-light p-4 sm:grid-cols-2">
          <DirectoryFilter
            label="Danh mục"
            value={categoryId}
            options={filters.result.data.categories}
            onChange={(value) => filterBy('categoryId', value)}
          />
          <DirectoryFilter
            label="Công đoạn"
            value={stageId}
            options={filters.result.data.stages}
            onChange={(value) => filterBy('stageId', value)}
          />
        </div>
      )}
      {!filters.result && (
        <div
          role="status"
          aria-label="Đang tải bộ lọc"
          className="grid gap-3 rounded-card border border-paper-edge bg-paper-light p-4 sm:grid-cols-2"
        >
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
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
          <ul className={gridClass}>
            {data.items.map((showroom) => (
              <DirectoryCard key={showroom.id} showroom={showroom} />
            ))}
          </ul>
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
