import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { icon, type LatLngTuple } from 'leaflet';
import markerUrl from 'leaflet/dist/images/marker-icon.png';
import markerRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import 'leaflet/dist/leaflet.css';

const villageCenter: LatLngTuple = [21.02, 105.585];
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
    if (!map.getBounds().contains(next)) map.panTo(next);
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
  return (
    <div
      className="relative isolate overflow-hidden rounded-card border border-paper-edge"
      role="group"
      aria-label="Bản đồ chọn vị trí xưởng"
    >
      <MapContainer
        className="h-64 w-full [&_.leaflet-control-zoom_a]:!h-11 [&_.leaflet-control-zoom_a]:!w-11 [&_.leaflet-control-zoom_a]:!leading-[2.75rem] [&_.leaflet-control-attribution_a]:inline-flex [&_.leaflet-control-attribution_a]:min-h-touch [&_.leaflet-control-attribution_a]:min-w-touch [&_.leaflet-control-attribution_a]:items-center"
        center={point ?? villageCenter}
        zoom={14}
        scrollWheelZoom={false}
      >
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
