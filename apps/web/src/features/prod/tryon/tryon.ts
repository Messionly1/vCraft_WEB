// "Treo thử quạt": pure layout maths for the try-on stage. Positions are fractions of the stage
// (x, y = centre of the fan, 0..1), width is a fraction of the stage width, rotation in degrees.

export interface Placed {
  key: string;
  sampleId: string;
  x: number;
  y: number;
  w: number;
  rot: number;
}

export const MIN_W = 0.05;
export const MAX_W = 0.8;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const r3 = (value: number) => Math.round(value * 1000) / 1000 + 0;

/** Keep a fan's centre on the stage and its size and turn within bounds. */
export function clampPlaced(item: Placed): Placed {
  return {
    ...item,
    x: r3(clamp(item.x, 0, 1)),
    y: r3(clamp(item.y, 0, 1)),
    w: r3(clamp(item.w, MIN_W, MAX_W)),
    rot: Math.round(clamp(item.rot, -180, 180)),
  };
}

/** `count` copies side by side, centred on (cx, cy), filling `span` of the stage width. */
export function arrangeRow(count: number, cx: number, cy: number, span = 0.8) {
  const n = Math.max(1, Math.round(count));
  const slot = span / n;
  const w = clamp(slot * 0.92, MIN_W, MAX_W);
  return Array.from({ length: n }, (_, i) => ({
    x: r3(clamp(cx - span / 2 + slot * (i + 0.5), 0, 1)),
    y: r3(cy),
    w: r3(w),
    rot: 0,
  }));
}

/**
 * `count` copies on an arc, each turned to face out from the arc's centre, like the ribs of one big
 * fan. The arc opens `spread` degrees above (cx, cy) with radius `radius` (stage-width units).
 */
export function arrangeArc(
  count: number,
  cx: number,
  cy: number,
  aspect: number,
  radius = 0.3,
  spread = 140,
) {
  const n = Math.max(1, Math.round(count));
  const step = n === 1 ? 0 : spread / (n - 1);
  const w = clamp(((radius * Math.PI * spread) / 180 / Math.max(1, n)) * 1.15, MIN_W, 0.3);
  return Array.from({ length: n }, (_, i) => {
    const angle = n === 1 ? 0 : -spread / 2 + step * i;
    const rad = (angle * Math.PI) / 180;
    return {
      x: r3(clamp(cx + radius * Math.sin(rad), 0, 1)),
      // y is a share of the stage height: divide the width-units offset by the stage aspect inverse.
      y: r3(clamp(cy - radius * Math.cos(rad) * aspect, 0, 1)),
      w: r3(w),
      rot: Math.round(angle),
    };
  });
}

/** Pixel box of a placed fan on a stage of `stageW` × `stageH` px, for a photo of ratio `ratio`. */
export function placedBox(item: Placed, ratio: number, stageW: number, stageH: number) {
  const width = item.w * stageW;
  const height = width / ratio;
  return { cx: item.x * stageW, cy: item.y * stageH, width, height };
}

/** Next stacking: move one fan to the end (drawn last = in front). */
export function bringToFront(items: readonly Placed[], key: string) {
  const item = items.find((i) => i.key === key);
  return item ? [...items.filter((i) => i.key !== key), item] : [...items];
}

/**
 * Which sample hangs in each of `count` spots: the chosen one first, then the others in turn, so a
 * whole set alternates its designs.
 */
export function cycleSamples(ids: readonly string[], first: string | null, count: number) {
  const unique = [...new Set(ids)];
  if (!unique.length) return [];
  const start = first && unique.includes(first) ? unique.indexOf(first) : 0;
  const order = [...unique.slice(start), ...unique.slice(0, start)];
  return Array.from({ length: Math.max(0, Math.round(count)) }, (_, i) => order[i % order.length]!);
}
