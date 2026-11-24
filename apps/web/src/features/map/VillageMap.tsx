import { divIcon } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { todayHoursLabel } from '../../shared/lib/openingHours';
import { ImageFrame } from '../../shared/ui';
import { ReducedMotionMapKeyboard } from '../show/LocationMap';
import { linkClass, showroomMapControls } from '../show/showroomUi';

const openIcon = divIcon({
  className: 'grid place-items-center',
  html: '<span aria-hidden="true" class="grid h-8 w-8 place-items-center rounded-full border-2 border-paper-light bg-success text-lg font-bold text-white shadow-card">✓</span>',
  iconSize: [44, 44],
});

const closedIcon = divIcon({
  className: 'grid place-items-center',
  html: '<span aria-hidden="true" class="grid h-8 w-8 place-items-center rounded-control border-2 border-paper-light bg-ink-muted text-lg font-bold text-white shadow-card">−</span>',
  iconSize: [44, 44],
});

export function openStatus(open: boolean) {
  return open ? 'Đang mở cửa' : 'Đã đóng cửa';
}

interface Props {
  config: Schemas['MapConfig'];
  workshops: Schemas['MapWorkshop'][];
  now: Date;
  onTileError: () => void;
}

export function VillageMap({ config, workshops, now, onTileError }: Props) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <MapContainer
      center={[config.center.latitude, config.center.longitude]}
      zoom={config.defaultZoom}
      zoomAnimation={!reducedMotion}
      inertia={!reducedMotion}
      className={`isolate h-[65vh] rounded-card bg-paper-dark [&_.leaflet-popup-close-button]:!h-11 [&_.leaflet-popup-close-button]:!w-11 ${showroomMapControls}`}
    >
      <ReducedMotionMapKeyboard />
      <TileLayer
        url={config.tileUrl}
        attribution={config.tileAttribution}
        eventHandlers={{ tileerror: onTileError }}
      />
      {workshops.map((pin) => (
        <Marker
          key={pin.showroomId}
          position={[pin.latitude, pin.longitude]}
          icon={pin.isOpenNow ? openIcon : closedIcon}
          title={`${pin.name}: ${openStatus(pin.isOpenNow)}`}
        >
          <Popup>
            <article className="grid w-44 gap-1 text-sm text-ink">
              <ImageFrame image={pin.coverImage} alt={pin.name} variant="thumb" ratio="16/9" />
              <h2 className="text-lg font-semibold">{pin.name}</h2>
              <span>{todayHoursLabel(pin.openingHours, now)}</span>
              <strong>{openStatus(pin.isOpenNow)}</strong>
              {pin.acceptsVisitors && <span>Nhận khách tham quan / trải nghiệm</span>}
              <a href={`tel:${pin.contactPhone}`} className={linkClass}>
                {pin.contactPhone}
              </a>
              <Link to={`/showroom/${encodeURIComponent(pin.slug)}`} className={linkClass}>
                Xem showroom
              </Link>
            </article>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
