import type { Schemas } from '../../shared/api/client';

import { Skeleton, SkeletonGrid, SkeletonText } from '../../shared/ui';

export const gridClass = 'grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4';
export const showroomMapControls =
  'w-full min-w-0 [&_.leaflet-control-zoom_a]:!grid [&_.leaflet-control-zoom_a]:!min-h-touch [&_.leaflet-control-zoom_a]:!min-w-touch [&_.leaflet-control-zoom_a]:!place-items-center [&_.leaflet-control-zoom_a]:!bg-paper-light [&_.leaflet-control-zoom_a]:!text-ink [&_.leaflet-control-zoom_a:focus-visible]:!outline [&_.leaflet-control-zoom_a:focus-visible]:!outline-2 [&_.leaflet-control-zoom_a:focus-visible]:!outline-brand-700 [&_.leaflet-control-attribution]:!bg-paper-light [&_.leaflet-control-attribution]:!text-ink [&_.leaflet-control-attribution_a]:inline-flex [&_.leaflet-control-attribution_a]:min-h-touch [&_.leaflet-control-attribution_a]:min-w-touch [&_.leaflet-control-attribution_a]:items-center [&_.leaflet-control-attribution_a]:!text-brand';
export const linkClass =
  'inline-flex min-h-touch min-w-0 max-w-full items-center break-words font-semibold text-brand-dark underline underline-offset-4 hover:text-accent [overflow-wrap:anywhere]';

export function ShowroomTags({
  categories,
  stages,
}: Pick<Schemas['ShowroomCard'], 'categories' | 'stages'>) {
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

export function ShowroomSkeleton({ detail = false }: { detail?: boolean }) {
  if (!detail) {
    return (
      <SkeletonGrid count={6} className={gridClass} mediaClassName="aspect-square">
        <SkeletonText lines={3} />
      </SkeletonGrid>
    );
  }

  return (
    <div role="status" aria-label="Đang tải showroom" className="space-y-4">
      <Skeleton className="h-11 w-32" />
      <Skeleton className="aspect-video rounded-card" />
      <SkeletonText lines={2} />
      <SkeletonText lines={4} />
      <SkeletonGrid count={4} className={gridClass} mediaClassName="aspect-square" />
    </div>
  );
}
