// Pure geometry of the home-page fan (SCR-01 hero). Angles are in degrees, measured from the
// vertical "up" direction, clockwise positive (SVG y axis points down). The pivot is (0, 0).

/** Total opening of the fan when fully spread. */
export const SPAN = 160;
/** Outer radius of the leaf and inner radius where the leaf starts (the sticks show below it). */
export const R_OUTER = 420;
export const R_INNER = 150;

export function panelWidth(panels: number) {
  return SPAN / panels;
}

/** Final (fully open) centre angle of panel `index`. */
export function panelAngle(index: number, panels: number) {
  return -SPAN / 2 + panelWidth(panels) * (index + 0.5);
}

export function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

/** Point on the circle of radius `r` at angle `deg`. */
export function polar(r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [r * Math.sin(rad), -r * Math.cos(rad)];
}

/** SVG path of an annulus sector between angles `from` and `to`. */
export function sectorPath(from: number, to: number, rInner = R_INNER, rOuter = R_OUTER) {
  const large = to - from > 180 ? 1 : 0;
  const [x1, y1] = polar(rOuter, from);
  const [x2, y2] = polar(rOuter, to);
  const [x3, y3] = polar(rInner, to);
  const [x4, y4] = polar(rInner, from);
  const f = (n: number) => n.toFixed(2);
  return (
    `M${f(x1)} ${f(y1)}A${rOuter} ${rOuter} 0 ${large} 1 ${f(x2)} ${f(y2)}` +
    `L${f(x3)} ${f(y3)}A${rInner} ${rInner} 0 ${large} 0 ${f(x4)} ${f(y4)}Z`
  );
}

/** Angle (from vertical) and distance of a point relative to the pivot. */
export function toPolar(dx: number, dy: number) {
  return { angle: (Math.atan2(dx, -dy) * 180) / Math.PI, radius: Math.hypot(dx, dy) };
}

/**
 * Openness while dragging: spreading the pointer away from the centre line opens the fan, moving it
 * back closes it. Relative to where the drag started, so grabbing an open fan does not make it jump.
 */
export function openFromDrag(startOpen: number, startAngle: number, angle: number) {
  return clamp01(startOpen + (Math.abs(angle) - Math.abs(startAngle)) / (SPAN / 2));
}

/** Where a released fan settles: follow the drag direction, with a small dead zone. */
export function settleTarget(startOpen: number, open: number) {
  if (open > startOpen + 0.03) return 1;
  if (open < startOpen - 0.03) return 0;
  return open > 0.5 ? 1 : 0;
}

/** Chapter under a point of the fully open fan, or -1 when the point is outside the leaf. */
export function chapterAt(angle: number, radius: number, chapters: number) {
  if (radius < R_INNER * 0.6 || radius > R_OUTER + 10) return -1;
  if (Math.abs(angle) > SPAN / 2) return -1;
  return Math.min(chapters - 1, Math.floor((angle + SPAN / 2) / (SPAN / chapters)));
}

export function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3;
}
