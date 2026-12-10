// Bản đồ đi kèm danh bạ (tải lười): ghim quạt của các hộ trên trang hiện tại, xòe ra khi rê vào thẻ.
import { latLngBounds, type Marker as LeafletMarker } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from 'react-leaflet';
import { fanIcon } from '../../map/VillageMap';
import '../../map/villageMap.css';
import { ReducedMotionMapKeyboard } from '../LocationMap';
import { showroomMapControls } from '../showroomUi';
import type { Pin } from './directoryLogic';

/** Frame the pins whenever the set changes; fix the size when the map was shown after being hidden. */
function Frame({ pins }: { pins: Pin[] }) {
  const map = useMap();
  const key = pins.map(({ showroomId }) => showroomId).join(',');
  useEffect(() => {
    map.invalidateSize();
    if (pins.length === 0) return;
    const bounds = latLngBounds(pins.map((pin) => [pin.latitude, pin.longitude]));
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 16, animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for `pins`
  }, [map, key]);
  return null;
}

export default function DirectoryMap({
  pins,
  openIds,
  activeId,
  onPick,
  onHover,
}: {
  /** In card order; the number on each pin is its place in the list. */
  pins: Pin[];
  openIds: Set<string>;
  activeId?: string;
  onPick: (showroomId: string) => void;
  onHover: (showroomId: string | undefined) => void;
}) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const markers = useRef(new Map<string, LeafletMarker>());
  // Keep the active pin above its neighbours.
  useEffect(() => {
    markers.current.forEach((marker, id) => marker.setZIndexOffset(id === activeId ? 1000 : 0));
  }, [activeId]);
  return (
    <div className="vc-village-map relative isolate h-full overflow-hidden rounded-card border border-paper-edge shadow-raised">
      <MapContainer
        center={pins[0] ? [pins[0].latitude, pins[0].longitude] : [21.0, 105.6]}
        zoom={15}
        scrollWheelZoom={false}
        zoomAnimation={!reducedMotion}
        inertia={!reducedMotion}
        aria-label="Bản đồ các hộ trong danh sách"
        className={`h-full min-h-[20rem] bg-paper-dark ${showroomMapControls}`}
      >
        <ReducedMotionMapKeyboard />
        <Frame pins={pins} />
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        {pins.map((pin, index) => (
          <Marker
            key={pin.showroomId}
            position={[pin.latitude, pin.longitude]}
            icon={fanIcon(openIds.has(pin.showroomId), index + 1, pin.showroomId === activeId)}
            alt={pin.name}
            keyboard={false}
            ref={(marker) => {
              if (marker) markers.current.set(pin.showroomId, marker);
              else markers.current.delete(pin.showroomId);
            }}
            eventHandlers={{
              click: () => onPick(pin.showroomId),
              mouseover: () => onHover(pin.showroomId),
              mouseout: () => onHover(undefined),
            }}
          >
            <Tooltip direction="top" offset={[0, -30]}>
              {pin.name}
            </Tooltip>
          </Marker>
        ))}
      </MapContainer>
      <div aria-hidden="true" className="vc-map-vignette pointer-events-none absolute inset-0 z-[400] rounded-card" />
    </div>
  );
}
