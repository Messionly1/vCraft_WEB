// Hình học quạt xếp nếp (không phụ thuộc three.js, để kiểm thử được).
// Quạt nằm trong mặt XY, chốt ở gốc, mở về phía +Y, mặt tranh nhìn về +Z. Bán kính lá quạt = 1.
// Mỗi tấm giấy giữa hai nan có bề rộng thật cố định; khi quạt khép, phần thừa dồn thành độ sâu nếp:
// (bề rộng chiếu)² + (độ sâu)² = (bề rộng thật)², nên quạt càng khép nếp càng sâu, như quạt thật.

export const PANELS = 28;
export const R_INNER = 0.38;
export const RINGS = 10;
/** Angle at which the paper would lie flat; real fans never open that far. */
export const FLAT_SPREAD = 182;

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Angle (deg, 0 = straight up, positive to the right) of fold line j for the given spread. */
export function foldAngle(j: number, spread: number) {
  return -spread / 2 + (spread * j) / PANELS;
}

/** Depth of a pleat per unit radius: the paper that no longer fits sideways goes into the fold. */
export function pleatDepth(spread: number) {
  const real = rad(FLAT_SPREAD / PANELS);
  const shown = rad(Math.min(spread, FLAT_SPREAD) / PANELS);
  return Math.sqrt(Math.max(0, real * real - shown * shown));
}

/** A point on fold line j at radius r; odd folds stand out towards the front. */
export function foldPoint(j: number, r: number, spread: number): [number, number, number] {
  const a = rad(foldAngle(j, spread));
  const z = j % 2 === 1 ? r * pleatDepth(spread) : 0;
  return [r * Math.sin(a), r * Math.cos(a), z];
}

/** Texture coordinate of fold j at radius r, laid out as the paper is when flat (half disc). */
export function foldUv(j: number, r: number): [number, number] {
  // The texture is a half disc (180°), a hair narrower than the flat paper so nothing wraps.
  const a = rad(-89 + (178 * j) / PANELS);
  return [0.5 + 0.5 * r * Math.sin(a), r * Math.cos(a)];
}

/** Radius of ring k, from the inner edge of the leaf to its rim. */
export function ringRadius(k: number) {
  return R_INNER + ((1 - R_INNER) * k) / RINGS;
}

/**
 * Flat-shaded triangle soup of the leaf: two triangles per panel and ring step.
 * Writes into `out` (length leafVertexCount() * 3) so the slider can update it in place.
 */
export function writeLeafPositions(spread: number, out: Float32Array) {
  let o = 0;
  const put = (p: [number, number, number]) => {
    out[o++] = p[0];
    out[o++] = p[1];
    out[o++] = p[2];
  };
  for (let j = 0; j < PANELS; j++) {
    for (let k = 0; k < RINGS; k++) {
      const r0 = ringRadius(k);
      const r1 = ringRadius(k + 1);
      const a = foldPoint(j, r0, spread);
      const b = foldPoint(j + 1, r0, spread);
      const c = foldPoint(j + 1, r1, spread);
      const d = foldPoint(j, r1, spread);
      put(a);
      put(b);
      put(c);
      put(a);
      put(c);
      put(d);
    }
  }
  return out;
}

export function writeLeafUvs(out: Float32Array) {
  let o = 0;
  const put = (p: [number, number]) => {
    out[o++] = p[0];
    out[o++] = p[1];
  };
  for (let j = 0; j < PANELS; j++) {
    for (let k = 0; k < RINGS; k++) {
      const r0 = ringRadius(k);
      const r1 = ringRadius(k + 1);
      put(foldUv(j, r0));
      put(foldUv(j + 1, r0));
      put(foldUv(j + 1, r1));
      put(foldUv(j, r0));
      put(foldUv(j + 1, r1));
      put(foldUv(j, r1));
    }
  }
  return out;
}

export const leafVertexCount = () => PANELS * RINGS * 6;

/** Ribs sit behind every valley fold (even j); the two outer ones are the guard sticks. */
export function ribFolds() {
  return Array.from({ length: PANELS / 2 + 1 }, (_, i) => i * 2);
}
