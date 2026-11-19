import { env } from '../../config/env';

type Coordinates = { lat: number; lng: number };
const radians = (degrees: number) => (degrees * Math.PI) / 180;

export function distanceKm(a: Coordinates, b: Coordinates): number {
  const latDelta = radians(b.lat - a.lat);
  const lngDelta = radians(b.lng - a.lng);
  const haversine =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(lngDelta / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, haversine)));
}

export function isInsideVillage(lat: number, lng: number): boolean {
  const center = { lat: env.VILLAGE_CENTER_LAT, lng: env.VILLAGE_CENTER_LNG };
  return distanceKm(center, { lat, lng }) <= env.VILLAGE_RADIUS_KM;
}
