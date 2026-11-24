import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { icon, type LatLngTuple, type PointTuple } from 'leaflet';
import markerUrl from 'leaflet/dist/images/marker-icon.png';
import markerRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import 'leaflet/dist/leaflet.css';
import { showroomMapControls } from './showroomUi';

const keyboardOffsets: Partial<Record<string, PointTuple>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function ReducedMotionMapKeyboard() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Leaflet cuộn bản đồ bằng JavaScript, nên cần bỏ hiệu ứng ngay khi xử lý phím mũi tên.
    function pan(event: KeyboardEvent) {
      const offset = keyboardOffsets[event.key];
      if (
        !offset ||
        !preference.matches ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.target !== container
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      const distance = (map.options.keyboardPanDelta ?? 80) * (event.shiftKey ? 3 : 1);
      map.panBy([offset[0] * distance, offset[1] * distance], { animate: false });
    }
    container.addEventListener('keydown', pan);
    return () => container.removeEventListener('keydown', pan);
  }, [map]);
  return null;
}

// Tâm làng Chàng Sơn, khớp VILLAGE_CENTER_* của API (OI-DES-06).
const villageCenter: LatLngTuple = [21.0346, 105.6054];
const workshopIcon = icon({
  iconUrl: markerUrl,
  iconRetinaUrl: markerRetinaUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function WorkshopPin({
  point,
  onPick,
}: {
  point?: LatLngTuple;
  onPick: (point: LatLngTuple) => void;
}) {
  const map = useMap();
  const [latitude, longitude] = point ?? villageCenter;
  useEffect(() => {
    const next: LatLngTuple = [latitude, longitude];
    if (!map.getBounds().contains(next)) {
      map.panTo(next, { animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches });
    }
  }, [map, latitude, longitude]);

  useMapEvents({
    click: ({ latlng }) => onPick([latlng.lat, latlng.wrap().lng]),
  });

  return point ? (
    <Marker
      position={point}
      icon={workshopIcon}
      interactive={false}
      keyboard={false}
      alt="Vị trí xưởng"
    />
  ) : null;
}

export default function LocationMap({
  point,
  onPick,
}: {
  point?: LatLngTuple;
  onPick: (point: LatLngTuple) => void;
}) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <div
      className="relative isolate overflow-hidden rounded-card border border-paper-edge"
      role="group"
      aria-label="Bản đồ chọn vị trí xưởng"
    >
      <MapContainer
        className={`h-64 ${showroomMapControls}`}
        zoomAnimation={!reducedMotion}
        inertia={!reducedMotion}
        aria-label="Bản đồ chọn vị trí xưởng"
        center={point ?? villageCenter}
        zoom={14}
        scrollWheelZoom={false}
      >
        <ReducedMotionMapKeyboard />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <WorkshopPin point={point} onPick={onPick} />
      </MapContainer>
    </div>
  );
}
