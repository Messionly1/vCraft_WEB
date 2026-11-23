import { env } from '../../config/env';
import type { Schema } from '../../contract';
import { cached } from '../../shared/redis/cache';
import { arePublicFiltersValid, isShowroomOpen } from '../show';
import { mapErrors } from './map.errors';
import { toPin } from './map.mapper';
import { listMapPinRows } from './map.repository';
import type { MapQuery } from './map.schemas';

export function getMapConfig(): Schema<'MapConfig'> {
  const latitude = env.VILLAGE_CENTER_LAT;
  // Fit the configured diameter into a 300px map on a narrow phone at this latitude.
  const metersPerPixel = 156543.0339 * Math.cos((latitude * Math.PI) / 180);
  const zoom = Math.floor(Math.log2((300 * metersPerPixel) / (2000 * env.VILLAGE_RADIUS_KM)));
  return {
    center: { latitude, longitude: env.VILLAGE_CENTER_LNG },
    defaultZoom: Math.max(0, Math.min(19, zoom)),
    radiusKm: env.VILLAGE_RADIUS_KM,
    tileUrl: env.MAP_TILE_URL,
    tileAttribution: '© OpenStreetMap contributors',
  };
}

export async function listMapWorkshops(query: MapQuery) {
  if (query.categoryId && !(await arePublicFiltersValid(query.categoryId))) {
    throw mapErrors.create('ERR-MAP-02');
  }
  const pins = await cached('cache:map:pins', async () => (await listMapPinRows()).flatMap((row) => toPin(row) ?? []));
  const now = new Date();
  const items: Schema<'MapWorkshop'>[] = [];
  for (const pin of pins) {
    if (query.hasExperience && !pin.acceptsVisitors) continue;
    if (query.categoryId && !pin.categories.some(({ id }) => id === query.categoryId)) continue;
    const isOpenNow = isShowroomOpen(pin.openingHours, now);
    if (query.openNow && !isOpenNow) continue;
    items.push({ ...pin, isOpenNow });
    if (items.length === 500) break;
  }
  return { items, total: items.length };
}
