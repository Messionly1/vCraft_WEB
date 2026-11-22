// Đầu trang dùng chung: đường dẫn ngược (breadcrumb), tiêu đề, mô tả, nút hành động.
// Mỗi trang có đúng một <h1> (trợ năng, NFR-14).
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from './cn';

export interface Crumb {
  label: string;
  to?: string;
}

export interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: Crumb[];
  /** Nút bên phải (xuống dòng dưới tiêu đề trên màn hình hẹp) */
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  className,
}: PageHeaderProps) {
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
                      className="inline-flex min-h-touch min-w-0 items-center hover:text-brand hover:underline [overflow-wrap:anywhere]"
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
        <h1 className="break-words font-display text-2xl font-semibold text-ink sm:text-3xl">
          {title}
        </h1>
        {description && <p className="mt-2 max-w-2xl break-words text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 sm:shrink-0">{actions}</div>}
    </header>
  );
}
