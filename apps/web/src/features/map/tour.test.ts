import { describe, expect, it } from 'vitest';
import {
  VISIT_MIN,
  distanceM,
  formatDistance,
  formatMinutes,
  planTour,
  tourLength,
  tourMinutes,
} from './tour';

const village = { latitude: 21.0, longitude: 105.6 };
// About 111 m per 0.001° of latitude.
const north = (k: number, id: string) => ({ id, latitude: 21.0 + 0.001 * k, longitude: 105.6 });

describe('distanceM', () => {
  it('measures a thousandth of a degree of latitude as about 111 m', () => {
    expect(distanceM(village, north(1, 'a'))).toBeCloseTo(111.2, 0);
  });
  it('is zero for the same point', () => {
    expect(distanceM(village, village)).toBe(0);
  });
});

describe('planTour', () => {
  it('walks to the nearest stop first, then onwards', () => {
    const route = planTour([north(3, 'c'), north(1, 'a'), north(2, 'b')], village);
    expect(route.map((s) => s.id)).toEqual(['a', 'b', 'c']);
  });
  it('keeps every stop exactly once and does not change the input', () => {
    const stops = [north(2, 'b'), north(-1, 'z'), north(1, 'a')];
    const route = planTour(stops, village);
    expect(route.map((s) => s.id).sort()).toEqual(['a', 'b', 'z']);
    expect(stops.map((s) => s.id)).toEqual(['b', 'z', 'a']);
  });
  it('handles no stops', () => {
    expect(planTour([], village)).toEqual([]);
  });
});

describe('tour length and time', () => {
  const route = [north(1, 'a'), north(2, 'b'), north(4, 'c')];
  it('sums the legs between stops', () => {
    expect(tourLength(route)).toBeCloseTo(3 * 111.2, 0);
  });
  it('adds a visit per stop to the walk', () => {
    expect(tourMinutes(route)).toBe(Math.round(333.6 / 75) + 3 * VISIT_MIN);
    expect(tourMinutes([])).toBe(0);
  });
});

describe('formatting', () => {
  it('rounds short distances to 10 m and writes km with a comma', () => {
    expect(formatDistance(347)).toBe('350 m');
    expect(formatDistance(3)).toBe('10 m');
    expect(formatDistance(1234)).toBe('1,2 km');
  });
  it('writes minutes and hours in Vietnamese', () => {
    expect(formatMinutes(45)).toBe('45 phút');
    expect(formatMinutes(120)).toBe('2 giờ');
    expect(formatMinutes(135)).toBe('2 giờ 15 phút');
  });
});
