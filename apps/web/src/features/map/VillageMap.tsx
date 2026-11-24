import { divIcon, latLngBounds } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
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
  // Đồng hồ (không dùng "−": trông giống nút thu nhỏ bản đồ).
  html: '<span aria-hidden="true" class="grid h-8 w-8 place-items-center rounded-full border-2 border-paper-light bg-ink-muted text-white shadow-card"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg></span>',
  iconSize: [44, 44],
});

/** Căn khung vừa các xưởng đang hiển thị; không có xưởng thì giữ tâm / zoom của cấu hình. */
function FitWorkshops({ workshops }: { workshops: Schemas['MapWorkshop'][] }) {
  const map = useMap();
  // Chỉ căn lại khi tập xưởng đổi (lọc), không phải mỗi lần render (đồng hồ 60 giây của trang).
  const key = workshops.map(({ showroomId }) => showroomId).join(',');
  useEffect(() => {
    if (workshops.length === 0) return;
    const bounds = latLngBounds(workshops.map((pin) => [pin.latitude, pin.longitude]));
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 16, animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` đại diện cho `workshops`
  }, [map, key]);
  return null;
}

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
      <FitWorkshops workshops={workshops} />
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
