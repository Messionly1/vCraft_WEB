// Phân trang dùng chung. Trang hiện tại nằm trên URL (?page=), các tham số lọc khác được giữ nguyên
// (design §17.2, NFR-19.3). Chuyển trang không tải lại trang (NFR-19.1).
//
//   const [params] = useSearchParams();
//   const page = parsePageParam(params.get('page'));   // truyền vào hàm gọi API
//   …
//   <Pagination meta={data.meta} />
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import type { Schemas } from '../api/client';
import { cn } from './cn';
import { pageRange, totalPages } from './pageRange';

export interface PaginationProps {
  meta: Schemas['PageMeta'];
  /** Tên tham số trên URL; đổi khi một trang có hai danh sách */
  param?: string;
  className?: string;
}

const ITEM =
  'inline-flex min-h-touch min-w-touch items-center justify-center rounded-control px-3 text-sm font-medium transition-colors duration-fast';

export function Pagination({ meta, param = 'page', className }: PaginationProps) {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const pages = totalPages(meta.total, meta.pageSize);
  if (pages <= 1) return null;

  const hrefFor = (p: number) => {
    const next = new URLSearchParams(params);
    if (p <= 1) next.delete(param);
    else next.set(param, String(p));
    const qs = next.toString();
    return `${pathname}${qs ? `?${qs}` : ''}`;
  };

  const current = meta.page;
  const edge = (p: number, label: string, text: string, disabled: boolean) =>
    disabled ? (
      <span className={cn(ITEM, 'text-ink-muted/50')} aria-disabled="true">
        {text}
      </span>
    ) : (
      <Link to={hrefFor(p)} className={cn(ITEM, 'text-brand hover:bg-brand-50')} aria-label={label}>
        {text}
      </Link>
    );

  return (
    <nav
      aria-label="Phân trang"
      className={cn('flex flex-wrap items-center justify-center gap-1', className)}
    >
      {edge(current - 1, 'Trang trước', '‹', current <= 1)}
      {/* Màn hình hẹp chỉ hiện "Trang x / y" để không tràn ngang ở 360 px */}
      <span className="px-2 text-sm text-ink-muted sm:hidden">
        Trang {current} / {pages}
      </span>
      <ul className="hidden items-center gap-1 sm:flex">
        {pageRange(current, pages).map((item, i) =>
          item === 'gap' ? (
            <li key={`gap-${i}`} aria-hidden="true" className="px-1 text-ink-muted">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                to={hrefFor(item)}
                aria-current={item === current ? 'page' : undefined}
                aria-label={`Trang ${item}`}
                className={cn(
                  ITEM,
                  item === current ? 'bg-brand text-paper-light' : 'text-ink hover:bg-brand-50',
                )}
              >
                {item}
              </Link>
            </li>
          ),
        )}
      </ul>
      {edge(current + 1, 'Trang sau', '›', current >= pages)}
    </nav>
  );
}
