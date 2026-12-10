// Người đi bộ trên bản đồ (TASK-MAP-01): hướng đi, dấu chân và thời gian đi một chặng.
import { distanceM, type Point } from '../tour';

/** Compass bearing from `a` to `b` in degrees (0 = north, 90 = east). Fine over a village. */
export function bearing(a: Point, b: Point) {
  const dx = (b.longitude - a.longitude) * Math.cos((a.latitude * Math.PI) / 180);
  const dy = b.latitude - a.latitude;
  if (!dx && !dy) return 0;
  return ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
}

export function lerpPoint(a: Point, b: Point, t: number): Point {
  return {
    latitude: a.latitude + (b.latitude - a.latitude) * t,
    longitude: a.longitude + (b.longitude - a.longitude) * t,
  };
}

export interface Step extends Point {
  /** Position along the leg, 0 … 1 (a step appears when the walker passes it). */
  t: number;
  /** -1 = left foot, 1 = right foot. */
  side: -1 | 1;
}

/** Footprints along a leg: roughly every `spacing` metres, at most `max`, feet alternating. */
export function footprints(a: Point, b: Point, spacing = 9, max = 60): Step[] {
  const d = distanceM(a, b);
  const n = Math.min(max, Math.floor(d / spacing));
  const steps: Step[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    steps.push({ ...lerpPoint(a, b, t), t, side: i % 2 ? 1 : -1 });
  }
  return steps;
}

/** How long the walker takes over a leg on screen: longer legs a little slower, within bounds. */
export function legDuration(metres: number) {
  return Math.round(Math.min(3200, Math.max(1200, 900 + metres * 6)));
}

/** Ease in and out, so the walker sets off and arrives softly. */
export function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}
