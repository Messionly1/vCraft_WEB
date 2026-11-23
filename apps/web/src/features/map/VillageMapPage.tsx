import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, type Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import type { operations } from '../../shared/api/types.gen';
import { isOpenNow } from '../../shared/lib/openingHours';
import { Button, EmptyState, ErrorBanner, PageHeader, Select, Skeleton } from '../../shared/ui';
import { listCategories } from '../show/api';
import { linkClass } from '../show/showroomUi';
import { openStatus, VillageMap } from './VillageMap';

function loadConfig(signal: AbortSignal) {
  return apiFetch<Schemas['MapConfig']>('/map/config', { signal });
}

function loadWorkshops(signal: AbortSignal) {
  type Pins = operations['listMapWorkshops']['responses'][200]['content']['application/json'];
  return apiFetch<Pins>('/map/workshops', { signal });
}

export default function VillageMapPage() {
  const config = useLoad(loadConfig);
  const workshops = useLoad(loadWorkshops);
  const categories = useLoad(listCategories);
  const [openOnly, setOpenOnly] = useState(false);
  const [visitorsOnly, setVisitorsOnly] = useState(false);
  const [category, setCategory] = useState('');
  const [tileFailed, setTileFailed] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const pins =
    workshops.resource.status === 'ready'
      ? workshops.resource.data.items
          .map((pin) => ({
            ...pin,
            isOpenNow: isOpenNow(pin.openingHours, now),
          }))
          .filter(
            (pin) =>
              (!openOnly || pin.isOpenNow) &&
              (!visitorsOnly || pin.acceptsVisitors) &&
              (!category || pin.categories.some(({ id }) => id === category)),
          )
      : [];

  function clearFilters() {
    setOpenOnly(false);
    setVisitorsOnly(false);
    setCategory('');
  }

  return (
    <section className="mx-auto grid max-w-page gap-4 px-4 py-6">
      <PageHeader title="Bản đồ làng nghề" />
      <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-card border border-paper-edge bg-paper-light p-3">
        <legend className="sr-only">Bộ lọc xưởng</legend>
        <label className="inline-flex min-h-touch items-center gap-2">
          <input
            type="checkbox"
            checked={openOnly}
            onChange={(e) => setOpenOnly(e.target.checked)}
          />
          Đang mở cửa
        </label>
        <label className="inline-flex min-h-touch items-center gap-2">
          <input
            type="checkbox"
            checked={visitorsOnly}
            onChange={(e) => setVisitorsOnly(e.target.checked)}
          />
          Có trải nghiệm
        </label>
        <label className="flex max-w-full items-center gap-2">
          Danh mục
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Tất cả</option>
            {categories.resource.status === 'ready' &&
              categories.resource.data.items.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
          </Select>
        </label>
        {workshops.resource.status === 'ready' && (
          <strong aria-live="polite">{pins.length} xưởng</strong>
        )}
      </fieldset>
      {categories.resource.status === 'error' && (
        <ErrorBanner error={categories.resource.error} onRetry={categories.reload} />
      )}
      {workshops.resource.status === 'error' && (
        <ErrorBanner error={workshops.resource.error} onRetry={workshops.reload} />
      )}
      {config.resource.status === 'error' && (
        <ErrorBanner error={config.resource.error} onRetry={config.reload} />
      )}
      {tileFailed && (
        <ErrorBanner error="Không tải được bản đồ. Bạn vẫn có thể xem danh sách xưởng bên dưới." />
      )}
      {config.resource.status === 'loading' && <Skeleton className="h-[65vh]" />}
      {config.resource.status === 'ready' && (
        <VillageMap
          config={config.resource.data}
          workshops={pins}
          now={now}
          onTileError={() => setTileFailed(true)}
        />
      )}
      {workshops.resource.status === 'loading' && <Skeleton className="h-12" />}
      {workshops.resource.status === 'ready' &&
        (pins.length === 0 ? (
          <EmptyState
            title="Không có xưởng phù hợp"
            action={<Button onClick={clearFilters}>Xóa bộ lọc</Button>}
          />
        ) : (
          <ul aria-label="Danh sách xưởng" className="divide-y divide-paper-edge">
            {pins.map((pin) => (
              <li
                key={pin.showroomId}
                className="flex flex-wrap items-center justify-between gap-x-4"
              >
                <Link className={linkClass} to={`/showroom/${encodeURIComponent(pin.slug)}`}>
                  {pin.name}
                </Link>
                <span className="text-sm">{openStatus(pin.isOpenNow)}</span>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}
