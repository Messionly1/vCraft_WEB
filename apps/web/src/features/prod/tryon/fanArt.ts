// One drawn folding fan for the try-on stage: every sample gets the same build (paper leaf with the
// product photo, pleats, bamboo ribs, two guard sticks, rivet and a red tassel at the tail), so a
// product photo of a stack of fans or a fan in a scene still hangs as one whole fan.
// Geometry is in a fixed view box; the SVG on screen and the canvas export both read it.

export const FAN_VIEW = { w: 200, h: 124 } as const;
export const FAN_RATIO = FAN_VIEW.w / FAN_VIEW.h;

const SPAN = 150;
const PIVOT = { x: 100, y: 100 };
const OUTER = 95;
const INNER = 30;
/** Ribs (sticks) of the fan, guards included. */
export const RIB_COUNT = 15;
/** Paper folds across the leaf. */
export const PLEATS = 18;

const rad = (deg: number) => (deg * Math.PI) / 180;
const r2 = (value: number) => Math.round(value * 100) / 100;

/** Angle of the k-th of n+1 evenly spaced lines across the span, measured from straight up. */
function angleAt(k: number, n: number) {
  return -SPAN / 2 + (SPAN * k) / n;
}

/** Point at `radius` from the pivot, `deg` from straight up (clockwise). */
export function polar(radius: number, deg: number) {
  return {
    x: r2(PIVOT.x + radius * Math.sin(rad(deg))),
    y: r2(PIVOT.y - radius * Math.cos(rad(deg))),
  };
}

function sector(r0: number, r1: number, a0: number, a1: number) {
  const p0 = polar(r1, a0);
  const p1 = polar(r1, a1);
  const p2 = polar(r0, a1);
  const p3 = polar(r0, a0);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${p0.x} ${p0.y}A${r1} ${r1} 0 ${large} 1 ${p1.x} ${p1.y}L${p2.x} ${p2.y}A${r0} ${r0} 0 ${large} 0 ${p3.x} ${p3.y}Z`;
}

/** The paper leaf (annular sector). */
export const LEAF_PATH = sector(INNER, OUTER, -SPAN / 2, SPAN / 2);

/** Alternate folds of the leaf: [path, shaded?]. */
export const PLEAT_PATHS = Array.from({ length: PLEATS }, (_, k) => ({
  d: sector(INNER, OUTER, angleAt(k, PLEATS), angleAt(k + 1, PLEATS)),
  shade: k % 2 === 1,
}));

/** Bamboo ribs between the rivet and the paper; the first and last are the thicker guards. */
export const RIBS = Array.from({ length: RIB_COUNT }, (_, k) => {
  const deg = angleAt(k, RIB_COUNT - 1);
  const guard = k === 0 || k === RIB_COUNT - 1;
  // Guards run the full length and past the rivet (the tail); inner ribs stop under the paper.
  const from = polar(guard ? -9 : -4, deg);
  const to = polar(guard ? OUTER + 2 : INNER + 6, deg);
  return { from, to, guard };
});

/** Box of the leaf in view-box units (top of the arc to the low inner corners), for the photo. */
export const LEAF_BOX = (() => {
  const corner = polar(INNER, SPAN / 2);
  const top = PIVOT.y - OUTER;
  return { x: PIVOT.x - OUTER, y: top, w: OUTER * 2, h: r2(corner.y - top) };
})();

export const RIVET = { ...PIVOT, r: 3.6 };
/** Tassel cord from the rivet down to the knot, then the fringe. */
export const TASSEL = { x: PIVOT.x, top: PIVOT.y + 3, knot: PIVOT.y + 12, end: PIVOT.y + 23 };
/** Where the hanging string meets the leaf (top centre of the paper). */
export const HANG_POINT = polar(OUTER, 0);

/** Source rectangle that covers `box` with an image of natural size `iw` × `ih` (object-fit: cover). */
export function coverRect(iw: number, ih: number, box: { w: number; h: number }) {
  const scale = Math.max(box.w / iw, box.h / ih);
  const sw = box.w / scale;
  const sh = box.h / scale;
  return { sx: (iw - sw) / 2, sy: (ih - sh) / 2, sw, sh };
}
