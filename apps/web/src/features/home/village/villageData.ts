// Pure helpers for the "Làng hôm nay" scenes of SCR-01 (FR-SHOW-11): the drying line and lane of gates,
// the communal notice board (the closing wish lanterns live in wishData.ts).

/**
 * Drop (px) of a peg below the cord ends, for the item at `index` of `count` spread evenly along a cord
 * that sags `sag` px in the middle. The cord is the quadratic curve y = 4·sag·t·(1 − t).
 */
export function hangDrop(index: number, count: number, sag: number): number {
  if (count <= 0) return 0;
  const t = (index + 0.5) / count;
  return Math.round(4 * sag * t * (1 - t) * 10) / 10;
}

/** Drop (px) of the cord at fraction `t` (0 … 1) of its length; lanterns hang between two fans. */
export function cordDrop(t: number, sag: number): number {
  const x = Math.min(1, Math.max(0, t));
  return Math.round(4 * sag * x * (1 - x) * 10) / 10;
}

/** A point on a fan whose rivet sits at (0, pivotY), at `radius` and `deg` degrees from straight up. */
function fanPoint(deg: number, radius: number, pivotY: number): string {
  const rad = (deg * Math.PI) / 180;
  const x = Math.sin(rad) * radius;
  const y = pivotY - Math.cos(rad) * radius;
  return `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`;
}

export type FanShape = {
  /** The paper leaf: an annulus sector between the inner and outer radius. */
  leaf: string;
  /** One path per pleat, alternately lit and shaded so the leaf reads as folded paper. */
  pleats: string[];
  /** Ribs from the rivet to the inner edge of the leaf. */
  ribs: string[];
  /** The two thick guard sticks along the outer edges. */
  guards: [string, string];
};

/**
 * Geometry of an open fan seen from the front, rivet at (0, pivotY), spread `spread` degrees,
 * with `folds` pleats between radius `inner` and `outer`.
 */
export function fanShape(
  folds: number,
  spread: number,
  inner: number,
  outer: number,
  pivotY: number,
): FanShape {
  const half = spread / 2;
  const at = (i: number) => -half + (spread * i) / folds;
  const leaf =
    `M${fanPoint(-half, outer, pivotY)} A${outer} ${outer} 0 0 1 ${fanPoint(half, outer, pivotY)} ` +
    `L${fanPoint(half, inner, pivotY)} A${inner} ${inner} 0 0 0 ${fanPoint(-half, inner, pivotY)} Z`;
  const pleats = Array.from({ length: folds }, (_, i) => {
    const a = at(i);
    const b = at(i + 1);
    return (
      `M${fanPoint(a, inner, pivotY)} L${fanPoint(a, outer, pivotY)} ` +
      `A${outer} ${outer} 0 0 1 ${fanPoint(b, outer, pivotY)} L${fanPoint(b, inner, pivotY)} Z`
    );
  });
  const ribs = Array.from(
    { length: folds + 1 },
    (_, i) => `M0 ${pivotY} L${fanPoint(at(i), inner + 4, pivotY)}`,
  );
  const guards: [string, string] = [
    `M0 ${pivotY} L${fanPoint(-half, outer + 2, pivotY)}`,
    `M0 ${pivotY} L${fanPoint(half, outer + 2, pivotY)}`,
  ];
  return { leaf, pleats, ribs, guards };
}

/** Stable small tilt in degrees (−range … +range) derived from an id, so a re-render never reshuffles. */
export function tiltFor(id: string, range = 3): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  const unit = ((hash >>> 0) % 1000) / 999; // 0 … 1
  return Math.round((unit * 2 - 1) * range * 10) / 10;
}

/** How many of the products hanging on the line come from each showroom. */
export function fansPerShowroom(
  products: Array<{ showroom: { id: string } }>,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { showroom } of products) counts.set(showroom.id, (counts.get(showroom.id) ?? 0) + 1);
  return counts;
}
