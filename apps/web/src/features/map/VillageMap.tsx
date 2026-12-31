import {
  divIcon,
  latLngBounds,
  type DivIcon,
  type Marker as LeafletMarker,
  type PopupEvent,
} from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './villageMap.css';
import { useEffect, useRef, type CSSProperties } from 'react';
import {
  MapContainer,
  Marker,
  Pane,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { todayHoursLabel } from '../../shared/lib/openingHours';
import { ImageFrame } from '../../shared/ui';
import { ReducedMotionMapKeyboard } from '../show/LocationMap';
import { linkClass, showroomMapControls } from '../show/showroomUi';
import { tileFilter, type Sky } from './village/timeOfDay';
import { FanClusterLayer } from './village/FanClusterLayer';
import { MARKER_SIZE } from './village/fanCluster';
import { WalkLayer } from './village/WalkLayer';

export type Pin = Schemas['MapWorkshop'];

export function openStatus(open: boolean) {
  return open ? 'Đang mở cửa' : 'Đã đóng cửa';
}

// Pin: a small fan. Open now = spread vermilion fan with a gold edge and a soft pulse;
// closed = folded fan in ink. The number is the stop on the one-morning walk.
const OPEN_FAN =
  '<path d="M0 4L-19 -7A22 22 0 0 1 19 -7Z" fill="#C4362A" stroke="#F6CF5A" stroke-width="2" stroke-linejoin="round"/>' +
  '<path d="M0 4L-14 -12M0 4L-5 -17M0 4L5 -17M0 4L14 -12" stroke="#F6CF5A" stroke-width="1.2" opacity=".8"/>' +
  '<path d="M-7 0A8 8 0 0 1 7 0" fill="none" stroke="#FCF9F2" stroke-width="3"/>';
const CLOSED_FAN =
  '<path d="M-3 4L3 4L6 -18L-6 -18Z" fill="#6B5E50" stroke="#FCF9F2" stroke-width="1.6" stroke-linejoin="round"/>' +
  '<path d="M0 3L0 -17" stroke="#D3AC72" stroke-width="1"/>';

// A red paper lantern that hangs over an open workshop after dark (shown by CSS only then).
const LANTERN =
  '<span class="vc-lantern"><svg viewBox="-8 0 16 24" width="16" height="24">' +
  '<path d="M0 0V4" stroke="#3A2412" stroke-width="1"/>' +
  '<rect x="-4" y="3" width="8" height="2.4" rx="1" fill="#F6CF5A"/>' +
  '<ellipse cy="11.5" rx="7" ry="6.5" fill="#D9342B"/>' +
  '<path d="M-3.5 6.5Q-5 11.5 -3.5 16.5M3.5 6.5Q5 11.5 3.5 16.5M0 5V18" stroke="#8E1B14" stroke-width=".8" fill="none"/>' +
  '<ellipse cy="11" rx="3" ry="3.5" fill="#FFD27A" opacity=".55"/>' +
  '<rect x="-4" y="17.4" width="8" height="2.4" rx="1" fill="#F6CF5A"/>' +
  '<path d="M0 19.8V24" stroke="#F6CF5A" stroke-width="1.4"/>' +
  '</svg></span>';

const icons = new Map<string, DivIcon>();
function fanIcon(open: boolean, stop: number, active: boolean) {
  const key = `${open}-${stop}-${active}`;
  let icon = icons.get(key);
  if (!icon) {
    icon = divIcon({
      className: 'vc-pin-icon',
      html:
        `<span aria-hidden="true" class="vc-pin${open ? ' is-open' : ''}${active ? ' is-active' : ''}">` +
        (open ? '<span class="vc-pin-pulse"></span>' + LANTERN : '') +
        `<svg viewBox="-24 -24 48 34" width="48" height="34">${open ? OPEN_FAN : CLOSED_FAN}` +
        '<circle r="3" cy="4" fill="#3A2412" stroke="#F6CF5A" stroke-width="1.2"/></svg>' +
        `<span class="vc-pin-num">${stop}</span></span>`,
      iconSize: [MARKER_SIZE, MARKER_SIZE],
      iconAnchor: [MARKER_SIZE / 2, (MARKER_SIZE * 3) / 4],
      popupAnchor: [0, -30],
    });
    icons.set(key, icon);
  }
  return icon;
}

/** Frame every shown workshop; refit only when the set changes (filters), not every render. */
function FitWorkshops({ workshops, paused }: { workshops: Pin[]; paused: boolean }) {
  const map = useMap();
  const key = workshops.map(({ showroomId }) => showroomId).join(',');
  useEffect(() => {
    if (paused || workshops.length === 0) return;
    const bounds = latLngBounds(workshops.map((pin) => [pin.latitude, pin.longitude]));
    map.fitBounds(bounds, { padding: [56, 56], maxZoom: 16, animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for `workshops`
  }, [map, key]);
  return null;
}

function MarkerKeyboard() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    let popup: PopupEvent['popup'] | undefined;
    let trigger: HTMLElement | undefined;
    let opener: HTMLElement | undefined;
    let focusFrame = 0;

    function focusPopup() {
      if (!popup || !opener || document.activeElement !== opener) return;
      cancelAnimationFrame(focusFrame);
      focusFrame = requestAnimationFrame(() => {
        // Keep focus where the viewer moved it while Leaflet was placing the popup.
        if (document.activeElement !== opener) return;
        popup
          ?.getElement()
          ?.querySelector<HTMLElement>('.leaflet-popup-close-button')
          ?.focus({ preventScroll: true });
      });
    }

    function opened({ popup: current }: PopupEvent) {
      popup = current;
      opener = trigger;
      focusPopup();
    }

    function closed({ popup: current }: PopupEvent) {
      if (popup === current) popup = undefined;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && popup) {
        event.preventDefault();
        event.stopPropagation();
        map.closePopup(popup);
        if (opener?.isConnected) opener.focus({ preventScroll: true });
        return;
      }
      const target = event.target;
      if (
        (event.key === 'Enter' || event.key === ' ') &&
        target instanceof HTMLElement &&
        target.matches('.vc-pin-icon[role="button"]')
      ) {
        event.preventDefault();
        if (event.repeat) return;
        trigger = target;
        target.click();
        trigger = undefined;
      }
    }

    // On narrow maps, the popup may only be focusable after Leaflet pans it into view.
    map.on('popupopen', opened).on('popupclose', closed).on('moveend', focusPopup);
    container.addEventListener('keydown', onKeyDown, true);
    return () => {
      cancelAnimationFrame(focusFrame);
      container.removeEventListener('keydown', onKeyDown, true);
      map.off('popupopen', opened).off('popupclose', closed).off('moveend', focusPopup);
    };
  }, [map]);
  return null;
}

/** Fly to the focused workshop and open its card. */
function FlyTo({
  target,
  markers,
  reduced,
  popup,
}: {
  target: Pin | undefined;
  markers: Map<string, LeafletMarker>;
  reduced: boolean;
  /** Open the workshop's card on arrival (not during a walk: the postcard shows instead). */
  popup: boolean;
}) {
  const map = useMap();
  useEffect(() => {
    if (!target) return;
    const open = () => {
      if (popup) markers.get(target.showroomId)?.openPopup();
      else map.closePopup();
    };
    const zoom = Math.max(map.getZoom(), 17);
    if (reduced) {
      map.setView([target.latitude, target.longitude], zoom, { animate: false });
      open();
      return;
    }
    map.once('moveend', open);
    map.flyTo([target.latitude, target.longitude], zoom, { duration: 1.3 });
    return () => {
      map.off('moveend', open);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `popup` is read when the flight ends
  }, [map, target, markers, reduced]);
  return null;
}

interface Props {
  config: Schemas['MapConfig'];
  /** Workshops in walking order (stop number = index + 1). */
  route: Pin[];
  now: Date;
  /** Highlighted pin (hovered card or current tour stop). */
  activeId: string | undefined;
  /** Workshop to fly to and open. */
  focus: Pin | undefined;
  /** Whether a guided walk is running (the view then follows it). */
  touring: boolean;
  showRoute: boolean;
  /** Sky at the time shown (tints the tiles, lights the lanterns). */
  sky: Sky;
  /** Current stop of the guided walk, or -1. */
  walkStop: number;
  onSelect: (pin: Pin) => void;
  onTileError: () => void;
}

export function VillageMap({
  config,
  route,
  now,
  activeId,
  focus,
  touring,
  showRoute,
  sky,
  walkStop,
  onSelect,
  onTileError,
}: Props) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const markers = useRef(new Map<string, LeafletMarker>());
  const path = route.map((pin) => [pin.latitude, pin.longitude] as [number, number]);
  return (
    <div
      className={`vc-village-map relative isolate overflow-hidden rounded-card border border-paper-edge shadow-raised${sky.lit ? ' is-lit' : ''}`}
      style={
        {
          '--tile-filter': tileFilter(sky),
          '--night': sky.night,
          '--glow': sky.glow,
        } as CSSProperties
      }
    >
      <MapContainer
        center={[config.center.latitude, config.center.longitude]}
        zoom={config.defaultZoom}
        zoomAnimation={!reducedMotion}
        inertia={!reducedMotion}
        className={`h-[62vh] min-h-[26rem] bg-paper-dark lg:h-[72vh] [&_.leaflet-popup-close-button]:!h-11 [&_.leaflet-popup-close-button]:!w-11 ${showroomMapControls}`}
      >
        <ReducedMotionMapKeyboard />
        <MarkerKeyboard />
        <FitWorkshops workshops={route} paused={touring} />
        <FlyTo target={focus} markers={markers.current} reduced={reducedMotion} popup={!touring} />
        <WalkLayer route={route} stop={walkStop} reduced={reducedMotion} />
        {/* Sky tint over the tiles but under the route and pins, so lanterns stay bright. */}
        <Pane name="vc-sky" style={{ zIndex: 250, pointerEvents: 'none' }}>
          <div aria-hidden="true" className="vc-sky-tint" />
          <div aria-hidden="true" className="vc-woodcut" />
        </Pane>
        <TileLayer
          url={config.tileUrl}
          attribution={config.tileAttribution}
          eventHandlers={{ tileerror: onTileError }}
        />
        {showRoute && path.length > 1 && (
          <>
            <Polyline
              positions={path}
              pathOptions={{ color: '#FCF9F2', weight: 9, opacity: 0.85, lineCap: 'round' }}
              interactive={false}
            />
            <Polyline
              positions={path}
              pathOptions={{
                color: '#B3261E',
                weight: 4,
                dashArray: '1 11',
                lineCap: 'round',
                className: 'vc-route',
              }}
              interactive={false}
            />
          </>
        )}
        <FanClusterLayer pins={route} focusIds={[focus?.showroomId, activeId]}>
          {(place) =>
            route.map(
              (pin, i) =>
                place(pin).visible && (
                  <Marker
                    key={pin.showroomId}
                    ref={(marker) => {
                      if (marker) markers.current.set(pin.showroomId, marker);
                      else markers.current.delete(pin.showroomId);
                    }}
                    position={place(pin).position}
                    icon={fanIcon(pin.isOpenNow, i + 1, pin.showroomId === activeId)}
                    zIndexOffset={pin.showroomId === activeId ? 1000 : 0}
                    title={`${i + 1}. ${pin.name}: ${openStatus(pin.isOpenNow)}`}
                    eventHandlers={{ click: () => onSelect(pin) }}
                  >
                    {/* Hover card: a silk ribbon flutters in the breeze over what the workshop makes. */}
                    <Tooltip
                      direction="right"
                      offset={[22, -12]}
                      opacity={1}
                      className="vc-silk-tip"
                    >
                      <span aria-hidden="true" className="vc-silk" />
                      <span className="block font-display text-base font-semibold leading-snug">
                        {pin.name}
                      </span>
                      {pin.categories.length > 0 && (
                        <span className="mt-1 block text-xs text-ink-muted">
                          Làm:{' '}
                          {pin.categories.map((c) => c.name.replace(/^Quạt\s+/i, '')).join(' · ')}
                        </span>
                      )}
                      <span className="mt-1.5 flex flex-wrap gap-1.5 whitespace-nowrap text-xs font-semibold">
                        <span
                          className={`rounded-pill px-2 py-0.5 ${pin.isOpenNow ? 'bg-success-soft text-success' : 'bg-paper-dark text-ink-muted'}`}
                        >
                          {openStatus(pin.isOpenNow)}
                        </span>
                        {pin.acceptsVisitors && (
                          <span className="rounded-pill bg-cham-soft px-2 py-0.5 text-cham">
                            Đón khách tham quan
                          </span>
                        )}
                      </span>
                    </Tooltip>
                    <Popup minWidth={240} maxWidth={260}>
                      <article className="grid gap-2 text-sm text-ink">
                        <div className="-mx-1 overflow-hidden rounded-control">
                          <ImageFrame
                            image={pin.coverImage}
                            alt={pin.name}
                            variant="thumb"
                            ratio="16/9"
                          />
                        </div>
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-dark">
                          Điểm {i + 1} trên hành trình
                        </p>
                        <h2 className="font-display text-lg font-semibold leading-snug">
                          {pin.name}
                        </h2>
                        <p className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-pill px-2 py-0.5 text-xs font-semibold ${
                              pin.isOpenNow
                                ? 'bg-success-soft text-success'
                                : 'bg-paper-dark text-ink-muted'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 rounded-full ${pin.isOpenNow ? 'bg-success' : 'bg-ink-faint'}`}
                            />
                            {openStatus(pin.isOpenNow)}
                          </span>
                          <span className="text-ink-muted">
                            {todayHoursLabel(pin.openingHours, now)}
                          </span>
                        </p>
                        {pin.acceptsVisitors && (
                          <p className="text-brand-dark">
                            Nhận khách tham quan, trải nghiệm làm quạt
                          </p>
                        )}
                        <div className="flex flex-wrap gap-x-3">
                          <Link
                            to={`/showroom/${encodeURIComponent(pin.slug)}`}
                            className={linkClass}
                          >
                            Xem showroom
                          </Link>
                          <a href={`tel:${pin.contactPhone}`} className={linkClass}>
                            Gọi {pin.contactPhone}
                          </a>
                          <a
                            href={`https://www.openstreetmap.org/directions?route=%3B${pin.latitude}%2C${pin.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            className={linkClass}
                          >
                            Chỉ đường
                          </a>
                        </div>
                      </article>
                    </Popup>
                  </Marker>
                ),
            )
          }
        </FanClusterLayer>
      </MapContainer>

      {/* Old-map dressing: paper vignette, cartouche and compass (decoration only) */}
      <div
        aria-hidden="true"
        className="vc-map-vignette pointer-events-none absolute inset-0 z-[400]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-3 z-[450] hidden rounded-control sm:block border border-brand-300/60 bg-paper-light/90 px-4 py-2 text-center shadow-card backdrop-blur-sm"
      >
        <p className="font-display text-lg font-semibold italic leading-tight text-ink">
          Làng Chàng Sơn
        </p>
        <p className="text-[0.65rem] uppercase tracking-[0.18em] text-brand-dark">
          Tây Phương · Hà Nội
        </p>
      </div>
      <svg
        aria-hidden="true"
        viewBox="-50 -50 100 100"
        className="pointer-events-none absolute bottom-6 left-3 z-[450] hidden h-20 w-20 sm:block"
      >
        <circle r="44" fill="#FCF9F2" fillOpacity="0.85" stroke="#A8733A" strokeWidth="1.5" />
        <circle r="36" fill="none" stroke="#D3AC72" strokeWidth="0.8" strokeDasharray="2 3" />
        <path d="M0 -40L7 0L0 40L-7 0Z" fill="#2B2118" />
        <path d="M0 -40L7 0L-7 0Z" fill="#B3261E" />
        <path d="M-40 0L0 -6L40 0L0 6Z" fill="#A8733A" opacity="0.75" />
        <text y="-28" textAnchor="middle" fontSize="11" fontWeight="700" fill="#B3261E">
          B
        </text>
      </svg>
    </div>
  );
}
