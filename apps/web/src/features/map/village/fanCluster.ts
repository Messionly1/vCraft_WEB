// Pure helpers for the fan cluster on the village map: workshops whose pins overlap at the current
// zoom are gathered under one folded fan; tapping it spreads them out along an arc like fan ribs.

export interface Point {
  x: number;
  y: number;
}

/** Pins closer than this (screen px) are gathered into one cluster. */
export const CLUSTER_PX = 40;

/**
 * Greedy grouping in the given order: each point joins the first group whose first point is within
 * `radius`, otherwise starts a new group. Returns groups of indexes; singletons included.
 */
export function clusterPoints(points: Point[], radius = CLUSTER_PX): number[][] {
  const groups: number[][] = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i]!;
    const home = groups.find((group) => {
      const q = points[group[0]!]!;
      return Math.hypot(p.x - q.x, p.y - q.y) < radius;
    });
    if (home) home.push(i);
    else groups.push([i]);
  }
  return groups;
}

/** Centre of a set of points. */
export function centroid(points: Point[]): Point {
  const n = Math.max(1, points.length);
  return {
    x: points.reduce((sum, p) => sum + p.x, 0) / n,
    y: points.reduce((sum, p) => sum + p.y, 0) / n,
  };
}

/** Rib length (px) of a spread cluster: longer when more pins need room on the arc. */
export function spreadRadius(count: number): number {
  return 64 + Math.max(0, count - 4) * 9;
}

/**
 * Screen offsets of `count` pins spread upwards along a fan arc around the cluster centre,
 * left to right; the arc widens with the count up to 160°.
 */
export function fanOffsets(count: number): Point[] {
  if (count <= 0) return [];
  const spread = Math.min(160, 40 * (count - 1));
  const radius = spreadRadius(count);
  return Array.from({ length: count }, (_, i) => {
    const angle = count > 1 ? -spread / 2 + (i * spread) / (count - 1) : 0;
    const rad = (angle * Math.PI) / 180;
    return {
      x: Math.round(radius * Math.sin(rad) * 10) / 10 + 0,
      y: Math.round(-radius * Math.cos(rad) * 10) / 10 + 0,
    };
  });
}
