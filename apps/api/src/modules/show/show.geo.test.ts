import { describe, expect, it } from 'vitest';
import { env } from '../../config/env';
import { distanceKm, isInsideVillage } from './show.geo';

const center = { lat: env.VILLAGE_CENTER_LAT, lng: env.VILLAGE_CENTER_LNG };

describe('showroom location', () => {
  it('returns zero at the village center', () => {
    expect(distanceKm(center, center)).toBe(0);
    expect(isInsideVillage(center.lat, center.lng)).toBe(true);
  });

  it('includes a point about 4 km away and excludes one about 6 km away', () => {
    const previous = env.VILLAGE_RADIUS_KM;
    env.VILLAGE_RADIUS_KM = 5;
    try {
      expect(distanceKm(center, { ...center, lat: center.lat + 0.036 })).toBeCloseTo(4, 1);
      expect(isInsideVillage(center.lat + 0.036, center.lng)).toBe(true);
      expect(distanceKm(center, { ...center, lat: center.lat + 0.054 })).toBeCloseTo(6, 1);
      expect(isInsideVillage(center.lat + 0.054, center.lng)).toBe(false);
    } finally {
      env.VILLAGE_RADIUS_KM = previous;
    }
  });
});
