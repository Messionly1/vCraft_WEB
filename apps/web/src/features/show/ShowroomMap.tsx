import { icon, type LatLngTuple } from 'leaflet';
import marker from 'leaflet/dist/images/marker-icon.png';
import markerRetina from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import { ReducedMotionMapKeyboard } from './LocationMap';
import { showroomMapControls } from './showroomUi';

const pin = icon({
  iconUrl: marker,
  iconRetinaUrl: markerRetina,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

export default function ShowroomMap({
  latitude,
  longitude,
  name,
}: {
  latitude: number;
  longitude: number;
  name: string;
}) {
  const position: LatLngTuple = [latitude, longitude];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <MapContainer
      center={position}
      zoom={15}
      scrollWheelZoom={false}
      zoomAnimation={!reducedMotion}
      inertia={!reducedMotion}
      aria-label="Bản đồ vị trí xưởng"
      className={`isolate h-60 rounded-card bg-paper-dark ${showroomMapControls}`}
    >
      <ReducedMotionMapKeyboard />
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <Marker position={position} icon={pin} alt={name} title={name} keyboard={false} />
    </MapContainer>
  );
}
