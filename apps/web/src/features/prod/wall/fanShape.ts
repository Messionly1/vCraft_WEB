// Geometry of a fan leaf drawn over a product photo (fan wall, SCR-04).
// The photo is clipped to a fan (annular sector); on hover it morphs to the full frame.
// CSS can only animate between two polygons with the same number of points, so both shapes
// are built here with the same point count.

export interface LeafGeometry {
  /** Width / height of the photo frame. */
  aspect: number;
  /** Opening angle of the fan, in degrees. */
  spanDeg: number;
  /** Inner radius as a share of the outer radius (where the paper starts on the ribs). */
  inner: number;
  /** Pivot height as a share of the frame height (the rivet sits near the bottom edge). */
  pivotY: number;
  /** Points on the outer arc (the paper edge). */
  outerSteps: number;
  /** Points on the inner arc. */
  innerSteps: number;
}

export const LEAF: LeafGeometry = {
  aspect: 3 / 2,
  spanDeg: 156,
  inner: 0.3,
  pivotY: 0.98,
  outerSteps: 15,
  innerSteps: 5,
};

/** A point in percent of the frame: [x%, y%]. */
export type Point = [number, number];

const round = (value: number) => Math.round(value * 100) / 100;

/** Pivot and outer radius in frame-width units (x in [0, 1], y in [0, 1 / aspect]). */
export function leafFrame(g: LeafGeometry = LEAF) {
  const half = (g.spanDeg / 2) * (Math.PI / 180);
  const height = 1 / g.aspect;
  const pivot = { x: 0.5, y: g.pivotY * height };
  const radius = Math.min(0.5 / Math.sin(half), pivot.y * 0.97);
  return { half, height, pivot, radius };
}

/** Angles of the outer arc, left to right, measured from the vertical. */
export function ribAngles(g: LeafGeometry = LEAF) {
  const { half } = leafFrame(g);
  return Array.from(
    { length: g.outerSteps },
    (_, i) => -half + (2 * half * i) / (g.outerSteps - 1),
  );
}

/** Outer arc left → right, then inner arc right → left. */
export function fanPolygon(g: LeafGeometry = LEAF): Point[] {
  const { half, height, pivot, radius } = leafFrame(g);
  const toPercent = (x: number, y: number): Point => [round(x * 100), round((y / height) * 100)];
  const outer = ribAngles(g).map((a) =>
    toPercent(pivot.x + radius * Math.sin(a), pivot.y - radius * Math.cos(a)),
  );
  const inner = Array.from({ length: g.innerSteps }, (_, i) => {
    const a = half - (2 * half * i) / (g.innerSteps - 1);
    return toPercent(
      pivot.x + g.inner * radius * Math.sin(a),
      pivot.y - g.inner * radius * Math.cos(a),
    );
  });
  return [...outer, ...inner];
}

/**
 * The full frame with as many points as `fanPolygon`: outer points walk up the left side,
 * across the top and down the right side (corners snapped exactly), inner points sit on the
 * bottom edge. Morphing then reads as the fan opening out into the photo.
 */
export function framePolygon(g: LeafGeometry = LEAF): Point[] {
  const height = 1 / g.aspect;
  const total = height + 1 + height;
  const along = (t: number): Point => {
    const d = t * total;
    if (d <= height) return [0, round((1 - d / height) * 100)];
    if (d <= height + 1) return [round((d - height) * 100), 0];
    return [100, round(((d - height - 1) / height) * 100)];
  };
  const outer = Array.from({ length: g.outerSteps }, (_, i) => along(i / (g.outerSteps - 1)));
  // Snap the nearest point to each top corner so the frame keeps square corners.
  for (const [t, corner] of [
    [height / total, [0, 0]],
    [(height + 1) / total, [100, 0]],
  ] as const) {
    const index = Math.round(t * (g.outerSteps - 1));
    outer[index] = [corner[0], corner[1]];
  }
  const inner = Array.from({ length: g.innerSteps }, (_, i): Point => [
    round(100 - (100 * i) / (g.innerSteps - 1)),
    100,
  ]);
  return [...outer, ...inner];
}

export function clipPath(points: Point[]) {
  return `polygon(${points.map(([x, y]) => `${x}% ${y}%`).join(', ')})`;
}

/** Topmost point of the fan, in percent of the frame width (where the hanging string ties on). */
export function leafTop(g: LeafGeometry = LEAF) {
  const { pivot, radius } = leafFrame(g);
  return round((pivot.y - radius) * 100);
}

export const FAN_CLIP = clipPath(fanPolygon());
export const FRAME_CLIP = clipPath(framePolygon());
