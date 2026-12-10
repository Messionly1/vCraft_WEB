import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { useLoad } from '../../../shared/api/useLoad';
import { listProducts } from '../api';
import { FanWall } from '../wall/FanWall';

// SCR-05: other fans of the same workshop, hung on one bamboo rail (reuses the fan wall).

const SHOWN = 5;

export function SameWorkshop({ product }: { product: Schemas['ProductPublic'] }) {
  const { id, showroom } = product;
  const load = useCallback(
    (signal: AbortSignal) =>
      listProducts({ showroomId: showroom.id, sort: 'newest', page: 1 }, signal),
    [showroom.id],
  );
  const { resource } = useLoad(load);
  if (resource.status !== 'ready') return null;
  const others = resource.data.items.filter((item) => item.id !== id).slice(0, SHOWN);
  if (others.length === 0) return null;
  return (
    <section className="grid gap-3" aria-labelledby="vc-same-title">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="vc-same-title" className="font-display text-2xl font-semibold">
          Cùng treo ở {showroom.name}
        </h2>
        <Link
          to={`/san-pham?showroomId=${encodeURIComponent(showroom.id)}`}
          className="inline-flex min-h-touch items-center font-medium text-brand underline hover:text-brand-dark"
        >
          Xem cả sạp của hộ
        </Link>
      </div>
      <FanWall products={others} priorityCount={0} headingLevel="h3" />
    </section>
  );
}
