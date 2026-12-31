// Pure helpers for the fan cluster on the village map: workshops whose pins overlap at the current
// zoom are gathered under one folded fan; tapping it spreads them out along an arc like fan ribs.

export interface Point {
  x: number;
  y: number;
}

export const MARKER_SIZE = 48;
/** Leave room for the focus ring and the small active-pin highlight. */
export const MARKER_SPACING = MARKER_SIZE + 8;

/**
 * Keep available preferred points in route order, then fit the remaining markers into free
 * space. An optional set of already placed markers stays fixed.
 */
export function spaceMarkerPoints(points: Point[], reserved: Point[] = []): Point[] {
  const cell = (coordinate: number) => Math.floor(coordinate / MARKER_SPACING);
  const cellKey = (x: number, y: number) => `${x}:${y}`;
  const occupied = new Map<string, Point>();
  const occupy = (p: Point) => occupied.set(cellKey(cell(p.x), cell(p.y)), p);
  const isFree = (p: Point) => {
    const col = cell(p.x);
    const row = cell(p.y);
    for (let y = row - 1; y <= row + 1; y++) {
      for (let x = col - 1; x <= col + 1; x++) {
        const other = occupied.get(cellKey(x, y));
        if (
          other &&
          Math.abs(p.x - other.x) < MARKER_SPACING &&
          Math.abs(p.y - other.y) < MARKER_SPACING
        ) {
          return false;
        }
      }
    }
    return true;
  };

  function findRoom(p: Point): Point {
    const step = MARKER_SPACING / 4;
    for (let ring = 1; ; ring++) {
      let best: Point | undefined;
      let bestDistance = Infinity;
      for (let y = -ring; y <= ring; y++) {
        for (let x = -ring; x <= ring; x++) {
          if (Math.max(Math.abs(x), Math.abs(y)) !== ring) continue;
          const distance = x * x + y * y;
          if (distance >= bestDistance) continue;
          const candidate = { x: p.x + x * step, y: p.y + y * step };
          if (!isFree(candidate)) continue;
          best = candidate;
          bestDistance = distance;
        }
      }
      if (best) return best;
    }
  }

  reserved.forEach(occupy);
  return points
    .map((p) => {
      if (!isFree(p)) return undefined;
      occupy(p);
      return p;
    })
    .map((p, i) => {
      if (p) return p;
      const free = findRoom(points[i]!);
      occupy(free);
      return free;
    });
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
