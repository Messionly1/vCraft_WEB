import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, type Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import type { operations } from '../../shared/api/types.gen';
import { playChime } from '../../shared/lib/fanSound';
import { isOpenNow, todayHoursLabel } from '../../shared/lib/openingHours';
import { Button, EmptyState, ErrorBanner, ImageFrame, Select, Skeleton, cn } from '../../shared/ui';
import { listCategories } from '../show/api';
import {
  distanceM,
  formatDistance,
  formatMinutes,
  planTour,
  tourLength,
  tourMinutes,
} from './tour';
import { openStatus, VillageMap, type Pin } from './VillageMap';
import { passport, usePassport } from './village/passport';
import type { PostcardData } from './village/postcard';
import { atVnMinutes, formatClock, skyAt, vnMinutes } from './village/timeOfDay';
import {
  PassportPanel,
  PostcardDialog,
  SealInkFilter,
  SkyDial,
  StopPostcard,
} from './village/VillageParts';

function loadConfig(signal: AbortSignal) {
  return apiFetch<Schemas['MapConfig']>('/map/config', { signal });
}

function loadWorkshops(signal: AbortSignal) {
  type Pins = operations['listMapWorkshops']['responses'][200]['content']['application/json'];
  return apiFetch<Pins>('/map/workshops', { signal });
}

/** How long a guided walk stays on each workshop before moving on. */
const STOP_MS = 5200;
/** When the walker reaches a stop, roughly (the leg animation is 1.2 … 3.2 s). */
const ARRIVE_MS = 1500;
/** The time-lapse "Tua một ngày": from 05:00 to 22:00, 10 minutes a tick. */
const LAPSE_FROM = 300;
const LAPSE_TO = 1320;
const LAPSE_TICK_MS = 90;

function Toggle({
  on,
  onChange,
  children,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={cn(
        'inline-flex min-h-touch items-center gap-2 rounded-pill border px-4 text-sm font-medium transition-colors duration-fast',
        on
          ? 'border-brand-dark bg-brand-dark text-paper-light'
          : 'border-paper-edge bg-paper-light text-ink hover:border-brand',
      )}
    >
      <span
        aria-hidden="true"
        className={cn('h-2 w-2 rounded-full', on ? 'bg-brand-200' : 'bg-ink-faint')}
      />
      {children}
    </button>
  );
}

const walkButton =
  'inline-flex min-h-touch items-center rounded-control border border-paper-light/30 px-3 text-sm disabled:opacity-40';

export default function VillageMapPage() {
  const config = useLoad(loadConfig);
  const workshops = useLoad(loadWorkshops);
  const categories = useLoad(listCategories);
  const [openOnly, setOpenOnly] = useState(false);
  const [visitorsOnly, setVisitorsOnly] = useState(false);
  const [category, setCategory] = useState('');
  const [tileFailed, setTileFailed] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [hoverId, setHoverId] = useState<string>();
  const [focus, setFocus] = useState<Pin>();
  const [stop, setStop] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const cards = useRef(new Map<string, HTMLLIElement>());
  /** Minutes past midnight (Vietnam) to preview the village at; null = live. */
  const [previewMin, setPreviewMin] = useState<number | null>(null);
  const [lapsing, setLapsing] = useState(false);
  const stamps = usePassport();
  const [freshId, setFreshId] = useState<string>();
  const [postcard, setPostcard] = useState<PostcardData>();

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const shownMin = previewMin ?? vnMinutes(now);
  const viewNow = useMemo(
    () => (previewMin === null ? now : atVnMinutes(now, previewMin)),
    [now, previewMin],
  );
  const sky = skyAt(shownMin);

  // Time-lapse: run the clock through one day, so the lanterns come on one by one.
  useEffect(() => {
    if (!lapsing) return;
    const timer = window.setInterval(
      () => setPreviewMin((m) => (m === null ? LAPSE_FROM : Math.min(m + 10, LAPSE_TO))),
      LAPSE_TICK_MS,
    );
    return () => window.clearInterval(timer);
  }, [lapsing]);

  // The time-lapse stops by itself at the end of the evening.
  useEffect(() => {
    if (lapsing && previewMin !== null && previewMin >= LAPSE_TO) setLapsing(false);
  }, [lapsing, previewMin]);

  const all = useMemo(
    () =>
      workshops.resource.status === 'ready'
        ? workshops.resource.data.items.map((pin) => ({
            ...pin,
            isOpenNow: isOpenNow(pin.openingHours, viewNow),
          }))
        : [],
    [workshops.resource, viewNow],
  );
  const pins = all.filter(
    (pin) =>
      (!openOnly || pin.isOpenNow) &&
      (!visitorsOnly || pin.acceptsVisitors) &&
      (!category || pin.categories.some(({ id }) => id === category)),
  );
  const centre = config.resource.status === 'ready' ? config.resource.data.center : undefined;
  const route = centre ? planTour(pins, centre) : pins;
  const routeKey = route.map((pin) => pin.showroomId).join(',');

  const touring = stop >= 0;
  const current = touring ? route[stop] : undefined;
  const openCount = all.filter((pin) => pin.isOpenNow).length;
  const visitorCount = all.filter((pin) => pin.acceptsVisitors).length;

  // A filter change ends the walk (its stops may be gone).
  useEffect(() => {
    setStop(-1);
    setPlaying(false);
  }, [routeKey]);

  // Each stop: fly there, chime, bring its card into view; while playing, move on after a while.
  useEffect(() => {
    if (!current) return;
    setFocus(current);
    playChime(stop);
    cards.current.get(current.showroomId)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (stop + 1 < route.length) setStop(stop + 1);
      else setPlaying(false);
    }, STOP_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- driven by the stop and play state
  }, [stop, playing, current?.showroomId]);

  // On arrival, stamp the passport; after the last stop, hand over the postcard.
  useEffect(() => {
    if (!current) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const last = stop === route.length - 1;
    let ending = 0;
    const timer = window.setTimeout(
      () => {
        if (
          passport.stamp({
            showroomId: current.showroomId,
            name: current.name,
            at: new Date().toISOString(),
          })
        )
          setFreshId(current.showroomId);
        if (last && playing) ending = window.setTimeout(openPostcard, 1400);
      },
      reduced || stop === 0 ? 300 : ARRIVE_MS,
    );
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(ending);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per stop reached
  }, [stop, current?.showroomId]);

  function openPostcard() {
    const byId = new Map(all.map((pin) => [pin.showroomId, pin]));
    const list = passport.read();
    const stops = list.flatMap((s) => {
      const pin = byId.get(s.showroomId);
      return pin ? [{ name: pin.name, latitude: pin.latitude, longitude: pin.longitude }] : [];
    });
    setPostcard({
      stops,
      stamps: list,
      distance: formatDistance(tourLength(stops)),
      date: new Date(),
    });
  }

  function clearFilters() {
    setOpenOnly(false);
    setVisitorsOnly(false);
    setCategory('');
  }

  function endWalk() {
    setStop(-1);
    setPlaying(false);
    setFocus(undefined);
  }

  const leg = current && stop > 0 ? distanceM(route[stop - 1]!, current) : 0;
  const clock = formatClock(shownMin);

  return (
    <section className="mx-auto grid max-w-[84rem] gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <header className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-dark sm:text-sm">
            Chương 05 · Bản đồ làng
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
            Đi một vòng làng quạt
          </h1>
          <p className="mt-2 max-w-2xl leading-relaxed text-ink-muted">
            Tìm xưởng đang mở cửa, xưởng đón khách tham quan, hoặc để vCraft dẫn bạn đi một vòng qua
            các hộ làm quạt theo tuyến gợi ý.
          </p>
        </div>
        {workshops.resource.status === 'ready' && (
          // Below lg the sky dial under the map says the same, so the map comes up sooner.
          <p className="hidden flex-wrap items-center gap-x-3 gap-y-1 self-start rounded-card lg:inline-flex border border-paper-edge bg-paper-light px-4 py-3 text-sm shadow-card lg:self-end">
            <span className="inline-flex items-center gap-2 font-semibold text-ink">
              <span aria-hidden="true" className="relative flex h-2.5 w-2.5">
                <span
                  className={cn(
                    'absolute inline-flex h-full w-full rounded-full opacity-60 motion-safe:animate-ping',
                    previewMin === null ? 'bg-success' : 'bg-brand',
                  )}
                />
                <span
                  className={cn(
                    'relative inline-flex h-2.5 w-2.5 rounded-full',
                    previewMin === null ? 'bg-success' : 'bg-brand',
                  )}
                />
              </span>
              {previewMin === null ? `Bây giờ ${clock}` : `Xem thử lúc ${clock}`}
            </span>
            <span className="text-ink-muted">
              {openCount}/{all.length} xưởng {previewMin === null ? 'đang mở' : 'mở lúc đó'} ·{' '}
              {visitorCount} xưởng đón khách
            </span>
          </p>
        )}
      </header>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Bộ lọc xưởng">
        <Toggle on={openOnly} onChange={setOpenOnly}>
          Đang mở cửa
        </Toggle>
        <Toggle on={visitorsOnly} onChange={setVisitorsOnly}>
          Có trải nghiệm
        </Toggle>
        <label className="flex max-w-full items-center gap-2 text-sm">
          <span className="sr-only">Danh mục</span>
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Mọi loại quạt</option>
            {categories.resource.status === 'ready' &&
              categories.resource.data.items.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
          </Select>
        </label>
        {workshops.resource.status === 'ready' && (
          <strong className="ml-auto text-sm" aria-live="polite">
            {pins.length} xưởng
          </strong>
        )}
      </div>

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

      <div className="grid gap-5 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <aside className="order-2 grid content-start gap-3 lg:order-1">
          {/* The guided walk */}
          {route.length > 1 && (
            <div className="relative overflow-hidden rounded-card bg-ink p-4 text-paper-light shadow-raised">
              <svg
                aria-hidden="true"
                viewBox="0 0 200 80"
                className="absolute -right-6 -top-4 h-28 w-56 text-brand-300 opacity-20"
              >
                <path
                  d="M5 70Q40 10 80 45T150 30T195 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeDasharray="2 8"
                  strokeLinecap="round"
                />
              </svg>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-300">
                Hành trình một buổi
              </p>
              <p className="mt-1 font-display text-xl font-semibold">
                {route.length} điểm · {formatDistance(tourLength(route))} ·{' '}
                {formatMinutes(tourMinutes(route))}
              </p>
              <p className="mt-1 text-sm text-paper-light/80">
                Đi bộ qua các xưởng theo tuyến gợi ý từ đầu làng (lần lượt tới xưởng gần nhất), mỗi
                xưởng dừng chừng 20 phút.
              </p>
              {current ? (
                <div className="mt-3 grid gap-2">
                  <p className="text-sm" aria-live="polite">
                    <span className="font-semibold text-brand-200">
                      Điểm {stop + 1}/{route.length}:
                    </span>{' '}
                    {current.name}
                    {stop > 0 && (
                      <span className="text-paper-light/70">
                        {' '}
                        · {formatDistance(leg)} từ điểm trước
                      </span>
                    )}
                  </p>
                  <div
                    className="h-1 overflow-hidden rounded-pill bg-paper-light/15"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-pill bg-brand-300 transition-[width] duration-base"
                      style={{ width: `${((stop + 1) / route.length) * 100}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={stop === 0}
                      onClick={() => setStop(stop - 1)}
                      className={walkButton}
                    >
                      Trước
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlaying(!playing)}
                      className="inline-flex min-h-touch items-center rounded-control bg-brand-300 px-3 text-sm font-semibold text-ink"
                    >
                      {playing ? 'Tạm dừng' : 'Tự đi tiếp'}
                    </button>
                    <button
                      type="button"
                      disabled={stop + 1 >= route.length}
                      onClick={() => setStop(stop + 1)}
                      className={walkButton}
                    >
                      Tiếp
                    </button>
                    <button
                      type="button"
                      onClick={endWalk}
                      className="inline-flex min-h-touch items-center rounded-control px-3 text-sm text-paper-light/80 underline-offset-4 hover:underline"
                    >
                      Kết thúc
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setStop(0);
                    setPlaying(true);
                  }}
                  className="mt-3 inline-flex min-h-touch items-center gap-2 rounded-control bg-gradient-to-r from-brand-300 via-brand-200 to-brand-300 px-4 text-sm font-semibold text-ink shadow-card"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M7 4v16l13-8Z" />
                  </svg>
                  Bắt đầu hành trình
                </button>
              )}
            </div>
          )}

          {all.length > 0 && (
            <PassportPanel
              workshops={centre ? planTour(all, centre) : all}
              stamps={stamps}
              freshId={freshId}
              onPostcard={openPostcard}
            />
          )}

          {workshops.resource.status === 'loading' && (
            <>
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </>
          )}
          {workshops.resource.status === 'ready' &&
            (pins.length === 0 ? (
              <EmptyState
                title="Không có xưởng phù hợp"
                action={<Button onClick={clearFilters}>Xóa bộ lọc</Button>}
              />
            ) : (
              <ol
                aria-label="Danh sách xưởng"
                className="grid gap-3 lg:max-h-[calc(72vh-12rem)] lg:overflow-y-auto lg:p-1"
              >
                {route.map((pin, i) => {
                  const active = pin.showroomId === (current?.showroomId ?? hoverId);
                  return (
                    <li
                      key={pin.showroomId}
                      ref={(el) => {
                        if (el) cards.current.set(pin.showroomId, el);
                        else cards.current.delete(pin.showroomId);
                      }}
                      onMouseEnter={() => setHoverId(pin.showroomId)}
                      onMouseLeave={() => setHoverId(undefined)}
                      className={cn(
                        'grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 rounded-card border bg-paper-light p-2 transition-[border-color,box-shadow] duration-base',
                        active ? 'border-accent shadow-raised' : 'border-paper-edge shadow-card',
                      )}
                    >
                      <div className="relative self-start overflow-hidden rounded-control">
                        <ImageFrame image={pin.coverImage} alt="" variant="thumb" ratio="1/1" />
                        <span
                          className={cn(
                            'absolute left-1 top-1 grid h-6 min-w-6 place-items-center rounded-pill px-1.5 text-xs font-bold text-paper-light',
                            pin.isOpenNow ? 'bg-accent' : 'bg-ink',
                          )}
                        >
                          {i + 1}
                        </span>
                      </div>
                      <div className="grid min-w-0 content-start gap-1 text-sm">
                        <button
                          type="button"
                          onClick={() => {
                            setPlaying(false);
                            setStop(-1);
                            setFocus({ ...pin });
                          }}
                          onFocus={() => setHoverId(pin.showroomId)}
                          onBlur={() => setHoverId(undefined)}
                          className="min-h-touch text-left font-display text-base font-semibold leading-snug text-ink underline-offset-4 hover:text-accent hover:underline"
                        >
                          {pin.name}
                          <span className="sr-only">: xem trên bản đồ</span>
                        </button>
                        <span className="flex flex-wrap items-center gap-x-2 text-ink-muted">
                          <span
                            className={cn(
                              'font-semibold',
                              pin.isOpenNow ? 'text-success' : 'text-ink-muted',
                            )}
                          >
                            {openStatus(pin.isOpenNow)}
                          </span>
                          {todayHoursLabel(pin.openingHours, viewNow)}
                        </span>
                        <span className="flex flex-wrap items-center gap-x-3">
                          {pin.acceptsVisitors && (
                            <span className="text-brand-dark">Đón khách tham quan</span>
                          )}
                          <Link
                            to={`/showroom/${encodeURIComponent(pin.slug)}`}
                            className="inline-flex min-h-touch items-center text-brand-dark underline underline-offset-4 hover:text-accent"
                          >
                            Showroom
                          </Link>
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ))}
        </aside>

        <div className="order-1 grid content-start gap-3 lg:order-2">
          {workshops.resource.status === 'ready' && (
            // Phones: map first, the dial right under it.
            <div className="order-last lg:order-none">
              <SkyDial
                minutes={shownMin}
                preview={previewMin !== null}
                sky={sky}
                openCount={openCount}
                total={all.length}
                lapsing={lapsing}
                onChange={(m) => {
                  setLapsing(false);
                  setPreviewMin(m);
                }}
                onLive={() => {
                  setLapsing(false);
                  setPreviewMin(null);
                }}
                onLapse={() => {
                  if (!lapsing && (previewMin === null || previewMin >= LAPSE_TO))
                    setPreviewMin(LAPSE_FROM);
                  setLapsing(!lapsing);
                }}
              />
            </div>
          )}
          {config.resource.status === 'loading' && <Skeleton className="h-[62vh] lg:h-[72vh]" />}
          {config.resource.status === 'ready' && (
            <div className="relative">
              <VillageMap
                config={config.resource.data}
                route={route}
                now={viewNow}
                sky={sky}
                walkStop={stop}
                activeId={current?.showroomId ?? hoverId ?? focus?.showroomId}
                focus={focus}
                touring={touring}
                showRoute={route.length > 1}
                onSelect={(pin) => setHoverId(pin.showroomId)}
                onTileError={() => setTileFailed(true)}
              />
              {current && (
                <StopPostcard
                  key={current.showroomId}
                  pin={current}
                  index={stop}
                  total={route.length}
                  now={viewNow}
                  stamped={stamps.some((s) => s.showroomId === current.showroomId)}
                />
              )}
            </div>
          )}
        </div>
      </div>
      <SealInkFilter />
      <PostcardDialog data={postcard} onClose={() => setPostcard(undefined)} />
    </section>
  );
}
