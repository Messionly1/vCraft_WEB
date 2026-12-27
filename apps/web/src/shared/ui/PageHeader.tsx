// Đầu trang dùng chung: đường dẫn ngược (breadcrumb), tiêu đề, mô tả, nút hành động.
// Mỗi trang có đúng một <h1> (trợ năng, NFR-14).
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from './cn';
import { AREA_LABEL, useWorkspaceArea } from './workspaceArea';

export interface Crumb {
  label: ReactNode;
  to?: string;
  className?: string;
  underlineOnHover?: boolean;
}

export interface PageHeaderProps {
  title: ReactNode;
  /** Dòng nhỏ viết hoa phía trên tiêu đề; trang công khai dùng kèm tiêu đề cỡ lớn. */
  eyebrow?: ReactNode;
  description?: ReactNode;
  breadcrumbs?: Crumb[];
  /** Nút bên phải (xuống dòng dưới tiêu đề trên màn hình hẹp) */
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  eyebrow,
  description,
  breadcrumbs,
  actions,
  className,
}: PageHeaderProps) {
  // Trong khu làm việc: nhãn khu có triện màu khu (nếu trang chưa đặt nhãn) và nét bút dưới tiêu đề.
  const area = useWorkspaceArea();
  const label = eyebrow ?? (area ? AREA_LABEL[area] : undefined);
  return (
    <header
      className={cn(
        'flex flex-col gap-4 pb-6 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Đường dẫn" className="mb-2">
            <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-muted">
              {breadcrumbs.map((c, i) => (
                <li key={`${c.label}-${i}`} className="flex min-w-0 items-center gap-1 break-words">
                  {i > 0 && <span aria-hidden="true">/</span>}
                  {c.to ? (
                    <Link
                      to={c.to}
                      className={cn(
                        'inline-flex min-h-touch min-w-0 items-center hover:text-brand [overflow-wrap:anywhere]',
                        c.underlineOnHover === false ? 'hover:no-underline' : 'hover:underline',
                        c.className,
                      )}
                    >
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current="page">{c.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        {label && (
          <p
            className={cn(
              'mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-brand-dark sm:text-sm',
              area && 'vc-area-eyebrow',
            )}
          >
            {label}
          </p>
        )}
        <h1
          className={cn(
            'break-words font-display font-semibold text-ink',
            label ? 'text-3xl leading-tight sm:text-4xl' : 'text-2xl sm:text-3xl',
            area && 'vc-area-title',
          )}
        >
          {title}
        </h1>
        {description && <p className="mt-2 max-w-2xl break-words text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 sm:shrink-0">{actions}</div>}
    </header>
  );
}
