import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { listCategories, listProcessStages, listShowrooms } from './api';
import {
  gridClass,
  linkClass,
  ShowroomImage,
  ShowroomNotice,
  ShowroomSkeleton,
  ShowroomTags,
} from './showroomUi';
import { useShowroomLoad } from './useShowroomLoad';

async function loadFilters(signal: AbortSignal) {
  const [categories, stages] = await Promise.all([
    listCategories(signal),
    listProcessStages(signal),
  ]);
  return { categories: categories.items, stages: stages.items };
}

function DirectoryCard({ showroom }: { showroom: Schemas['ShowroomCard'] }) {
  return (
    <Link
      to={`/showroom/${encodeURIComponent(showroom.slug)}`}
      className="group block overflow-hidden rounded-xl border border-paper-dark bg-white/55 hover:border-brand-light"
    >
      <ShowroomImage className="aspect-[4/3]" image={showroom.coverImage} size="thumb" />
      <div className="space-y-2.5 p-4">
        <h2 className="break-words text-lg font-semibold text-brand-dark group-hover:underline">
          {showroom.name}
        </h2>
        <ShowroomTags categories={showroom.categories} stages={showroom.stages} />
        <p className="text-sm text-ink-muted">
          {showroom.acceptsVisitors ? 'Có nhận khách tham quan' : 'Không nhận khách tham quan'}
        </p>
      </div>
    </Link>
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
      <select
        className="min-w-0 rounded-md border border-brand-light bg-white px-3 py-2 font-normal text-ink"
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Tất cả</option>
        {value && !options.some(({ id }) => id === value) && (
          <option value={value}>Không hợp lệ</option>
        )}
        {options.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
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
    <section className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:py-12">
      <h1 className="text-3xl font-bold text-brand-dark sm:text-4xl">Danh bạ hộ làm nghề</h1>
      {filters.result?.data && (
        <div className="grid gap-3 rounded-xl border border-paper-dark bg-white/55 p-4 sm:grid-cols-2">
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
      {filters.result && 'error' in filters.result && (
        <ShowroomNotice title="Không tải được bộ lọc" error={filters.result.error}>
          <button type="button" className={linkClass} onClick={filters.retry}>
            Thử lại
          </button>
        </ShowroomNotice>
      )}
      {!directory.result && <ShowroomSkeleton />}
      {directory.result && 'error' in directory.result && (
        <ShowroomNotice title="Không tải được danh bạ hộ" error={directory.result.error}>
          <div className="flex flex-wrap justify-center gap-4">
            <button type="button" className={linkClass} onClick={directory.retry}>
              Thử lại
            </button>
            {(categoryId || stageId) && (
              <Link to="/showroom" className={linkClass}>
                Xóa bộ lọc
              </Link>
            )}
          </div>
        </ShowroomNotice>
      )}
      {data &&
        (data.items.length ? (
          <div className={gridClass}>
            {data.items.map((showroom) => (
              <DirectoryCard key={showroom.id} showroom={showroom} />
            ))}
          </div>
        ) : (
          <ShowroomNotice title="Không có showroom phù hợp">
            {(categoryId || stageId) && (
              <Link to="/showroom" className={linkClass}>
                Xóa bộ lọc
              </Link>
            )}
          </ShowroomNotice>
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
            <span>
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
