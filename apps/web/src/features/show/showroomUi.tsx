import type { ReactNode } from 'react';
import type { Schemas } from '../../shared/api/client';

import { Skeleton, SkeletonGrid, SkeletonText } from '../../shared/ui';

export const gridClass = 'grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4';
export const showroomColumns = 'grid min-w-0 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]';
export const showroomMapControls =
  'w-full min-w-0 [&_.leaflet-control-zoom_a]:!grid [&_.leaflet-control-zoom_a]:!min-h-touch [&_.leaflet-control-zoom_a]:!min-w-touch [&_.leaflet-control-zoom_a]:!place-items-center [&_.leaflet-control-zoom_a]:!bg-paper-light [&_.leaflet-control-zoom_a]:!text-ink [&_.leaflet-control-zoom_a:focus-visible]:!outline [&_.leaflet-control-zoom_a:focus-visible]:!outline-2 [&_.leaflet-control-zoom_a:focus-visible]:!outline-brand-700 [&_.leaflet-control-attribution]:!bg-paper-light [&_.leaflet-control-attribution]:!text-ink [&_.leaflet-control-attribution_a]:inline-flex [&_.leaflet-control-attribution_a]:min-h-touch [&_.leaflet-control-attribution_a]:min-w-touch [&_.leaflet-control-attribution_a]:items-center [&_.leaflet-control-attribution_a]:!text-brand';
export const linkClass =
  'inline-flex min-h-touch min-w-0 max-w-full items-center break-words font-semibold text-brand-dark underline underline-offset-4 hover:text-accent [overflow-wrap:anywhere]';

export function ShowroomTags({
  categories,
  stages,
  compact = false,
}: Pick<Schemas['ShowroomCard'], 'categories' | 'stages'> & { compact?: boolean }) {
  if (compact) {
    const tags = [...categories, ...stages].map(({ name }) => name).join(' · ');
    return tags ? (
      <p className="truncate text-xs text-ink-muted" title={tags}>
        {tags}
      </p>
    ) : null;
  }
  return (
    <div className="flex min-w-0 flex-wrap gap-2 text-xs [overflow-wrap:anywhere]">
      {categories.map(({ id, name }) => (
        <span key={id} className="max-w-full rounded-pill bg-brand-100 px-2.5 py-1 text-brand-800">
          {name}
        </span>
      ))}
      {stages.map(({ id, name }) => (
        <span
          key={id}
          className="max-w-full rounded-pill border border-paper-edge px-2.5 py-1 text-ink-muted"
        >
          {name}
        </span>
      ))}
    </div>
  );
}

export function ShowroomSkeleton({
  detail = false,
  cover,
}: {
  detail?: boolean;
  /** Replaces the cover placeholder, e.g. with the image handed over by the card (detail only). */
  cover?: ReactNode;
}) {
  if (!detail) {
    return (
      <SkeletonGrid count={6} className={gridClass} mediaClassName="aspect-square">
        <SkeletonText lines={4} />
      </SkeletonGrid>
    );
  }

  return (
    <div role="status" aria-label="Đang tải showroom" className="space-y-8">
      <div className="space-y-4">
        <Skeleton className="h-11 w-32" />
        {cover ?? <Skeleton className="aspect-video rounded-card" />}
        <SkeletonText lines={2} />
      </div>
      <div className={showroomColumns}>
        <div className="min-w-0 space-y-8">
          <SkeletonText lines={4} />
          <SkeletonGrid count={4} className={gridClass} />
          <SkeletonGrid count={4} className={gridClass} />
          <div className={gridClass}>
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="aspect-[4/3] rounded-card" />
            ))}
          </div>
          <SkeletonGrid count={4} className={gridClass} mediaClassName="aspect-square" />
          <div className="space-y-2">
            <Skeleton className="mb-4 h-8 w-32" />
            {[0, 1, 2, 3, 4].map((item) => (
              <Skeleton key={item} className="min-h-touch w-2/3" />
            ))}
          </div>
        </div>
        <div className="min-w-0 space-y-8">
          <div className="space-y-4">
            <SkeletonText lines={2} />
            <Skeleton className="h-60 rounded-card" />
          </div>
          <SkeletonText lines={8} />
          <SkeletonText lines={3} />
        </div>
      </div>
    </div>
  );
}
