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
  'inline-flex min-h-touch min-w-touch items-center justify-center rounded-control px-3 text-sm font-medium motion-safe:transition-colors motion-safe:duration-fast';

export function Pagination({ meta, param = 'page', className }: PaginationProps) {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const pages = totalPages(meta.total, meta.pageSize);
  // ?page= vượt quá số trang (vd. ?page=99 khi chỉ còn 3 trang, do dán URL cũ): vẫn hiện thanh phân trang
  // để người dùng có đường quay lại, kể cả khi chỉ còn 1 trang.
  const outOfRange = meta.page > pages;
  if (pages <= 1 && !outOfRange) return null;

  const hrefFor = (p: number) => {
    const next = new URLSearchParams(params);
    if (p <= 1) next.delete(param);
    else next.set(param, String(p));
    const qs = next.toString();
    return `${pathname}${qs ? `?${qs}` : ''}`;
  };

  const current = Math.min(Math.max(meta.page, 1), pages);
  const edge = (p: number, label: string, text: string, disabled: boolean) =>
    disabled ? (
      <span className={cn(ITEM, 'text-ink-muted')} aria-disabled="true">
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
      {/* Vượt số trang thì "Trang trước" đưa về trang cuối có dữ liệu */}
      {outOfRange
        ? edge(pages, 'Về trang cuối', '‹', false)
        : edge(current - 1, 'Trang trước', '‹', current <= 1)}
      {/* Màn hình hẹp chỉ hiện "Trang x / y" để không tràn ngang ở 360 px */}
      <span
        className="inline-flex min-h-touch min-w-0 items-center break-all px-2 text-sm text-ink-muted sm:hidden"
        aria-current={outOfRange ? undefined : 'page'}
      >
        {outOfRange ? `Không có trang ${meta.page}` : `Trang ${current} / ${pages}`}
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
                aria-current={item === current && !outOfRange ? 'page' : undefined}
                aria-label={`Trang ${item}`}
                className={cn(
                  ITEM,
                  item === current && !outOfRange
                    ? 'bg-brand text-paper-light'
                    : 'text-ink hover:bg-brand-50',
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
