import type { ReactNode } from 'react';
import { ApiError, type Schemas } from '../../shared/api/client';

export const gridClass = 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3';
export const linkClass =
  'font-semibold text-brand-dark underline underline-offset-4 hover:text-accent';

export function ShowroomImage({
  image,
  size,
  className,
}: {
  image?: Schemas['ImageRef'];
  size: 'thumb' | 'medium' | 'large';
  className: string;
}) {
  return (
    <div className={`overflow-hidden bg-paper-dark ${className}`}>
      {image && (
        <img
          src={image.urls[size]}
          // Ảnh bìa (large): màn hẹp tự chọn bản medium; tải trước các ảnh khác cùng màn đầu (NFR-02.5)
          {...(size === 'large'
            ? {
                srcSet: `${image.urls.medium} 800w, ${image.urls.large} 1600w`,
                sizes: '(min-width: 1152px) 1120px, 100vw',
                fetchpriority: 'high',
              }
            : {})}
          alt={image.alt ?? ''}
          className="h-full w-full object-cover"
          loading={size === 'large' ? 'eager' : 'lazy'}
          decoding="async"
        />
      )}
    </div>
  );
}

export function ShowroomTags({
  categories,
  stages,
}: Pick<Schemas['ShowroomCard'], 'categories' | 'stages'>) {
  return (
    <div className="flex flex-wrap gap-2 text-xs">
      {categories.map(({ id, name }) => (
        <span key={id} className="rounded-full bg-paper-dark px-2.5 py-1 text-brand-dark">
          {name}
        </span>
      ))}
      {stages.map(({ id, name }) => (
        <span key={id} className="rounded-full border border-paper-dark px-2.5 py-1 text-ink-muted">
          {name}
        </span>
      ))}
    </div>
  );
}

export function ShowroomSkeleton({ detail = false }: { detail?: boolean }) {
  return (
    <div role="status" className={detail ? 'space-y-4' : gridClass}>
      <span className="sr-only">Đang tải showroom</span>
      {Array.from({ length: detail ? 1 : 6 }, (_, index) => (
        <div key={index} className="animate-pulse space-y-3" aria-hidden="true">
          <div
            className={`rounded-xl bg-paper-dark ${detail ? 'aspect-[16/7]' : 'aspect-[4/3]'}`}
          />
          <div className="h-5 w-2/3 rounded bg-paper-dark" />
          <div className="h-4 w-1/2 rounded bg-paper-dark" />
        </div>
      ))}
    </div>
  );
}

export function ShowroomNotice({
  children,
  title,
  error,
}: {
  children?: ReactNode;
  title: string;
  error?: unknown;
}) {
  return (
    <div
      role={error === undefined ? undefined : 'alert'}
      className="rounded-xl border border-paper-dark px-4 py-10 text-center"
    >
      <h2 className="text-xl font-semibold text-brand-dark">{title}</h2>
      {error !== undefined && (
        <p className="mt-2 text-ink-muted">
          {error instanceof ApiError ? error.message : 'Vui lòng thử lại sau.'}
        </p>
      )}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
