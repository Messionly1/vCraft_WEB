// "Quạt tách nền" (SCR-04 fan wall): many workshop photos already show one whole fan on a plain
// or patterned backdrop (white sheet, pale wall, printed cloth). Clipping such a photo to the fan
// leaf shows a fan inside a fan, so those photos hang as the fan itself: the backdrop is removed
// in the browser (no server work, the contract is frozen) and only the fan is drawn. Scenes and
// close-ups (people, many fans, a fan cut by the photo edge) keep the leaf clip.

export interface CutoutMask {
  /** Alpha 0..255 per pixel (row-major, width × height). */
  alpha: Uint8ClampedArray;
  /** Bounding box of the fan, in pixels. */
  box: { x: number; y: number; width: number; height: number };
}

type Rgb = [number, number, number];

/** Share of the border that must be backdrop. */
const MIN_BORDER_SHARE = 0.6;
/** A border colour enters the backdrop palette when it covers this share of the border. */
const MIN_PALETTE_SHARE = 0.02;
const MAX_PALETTE = 12;
/** Share of the picture the fan itself must cover (else it is a speck, not a product shot). */
const MIN_FAN_SHARE = 0.15;
const MAX_FAN_SHARE = 0.9;
/** Largest share of one image edge the fan may lie along. */
const MAX_EDGE_COVER = 0.8;
/** Share of the fitted paper band the found piece must already cover to count as a fan. */
const MIN_LEAF_COVER = 0.7;
/** Arc found on the top outline (share of its width) that is enough to rebuild eaten paper. */
const CLEAR_ARC = 0.5;
/** Least share of the paper band found when the arc is clear (the rest is rebuilt). */
const MIN_EATEN_COVER = 0.25;
/** Share of the piece allowed beside the fan above the rivet. */
const MAX_BESIDE = 0.12;
/** Half width of the handle kept under the rivet, as a share of the radius. */
const HANDLE_HALF_WIDTH = 0.16;
/** Below this depth under the rivet (share of the radius) the handle end is over. */
const HANDLE_END = 0.1;
/** Where the paper starts on the ribs, as a share of the radius. */
const PAPER_INNER = 0.35;

const dist = (data: ArrayLike<number>, i: number, c: Rgb) =>
  Math.max(
    Math.abs((data[i] ?? 0) - c[0]),
    Math.abs((data[i + 1] ?? 0) - c[1]),
    Math.abs((data[i + 2] ?? 0) - c[2]),
  );

const nearest = (data: ArrayLike<number>, i: number, palette: Rgb[]) => {
  let best = Infinity;
  for (const c of palette) best = Math.min(best, dist(data, i, c));
  return best;
};

/** The few colours the border is made of (a plain sheet gives one, a printed cloth a handful). */
export function borderPalette(data: ArrayLike<number>, border: number[]): Rgb[] {
  const buckets = new Map<number, [number, number, number, number]>();
  for (const p of border) {
    const r = data[p * 4] ?? 0;
    const g = data[p * 4 + 1] ?? 0;
    const b = data[p * 4 + 2] ?? 0;
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const sum = buckets.get(key) ?? [0, 0, 0, 0];
    sum[0] += r;
    sum[1] += g;
    sum[2] += b;
    sum[3] += 1;
    buckets.set(key, sum);
  }
  return [...buckets.values()]
    .filter((s) => s[3] >= border.length * MIN_PALETTE_SHARE)
    .sort((a, b) => b[3] - a[3])
    .slice(0, MAX_PALETTE)
    .map((s) => [s[0] / s[3], s[1] / s[3], s[2] / s[3]]);
}

/** Pivot (rivet), radius and half opening angle of the fan, in pixels and radians. */
export interface LeafFit {
  cx: number;
  cy: number;
  radius: number;
  half: number;
}

const angleOf = (fit: LeafFit, x: number, y: number) =>
  Math.atan2(x + 0.5 - fit.cx, fit.cy - (y + 0.5));
const radiusOf = (fit: LeafFit, x: number, y: number) =>
  Math.hypot(x + 0.5 - fit.cx, y + 0.5 - fit.cy);

/** Circle through three points, or null when they are (nearly) on a line. */
function circleOf(a: Pt, b: Pt, c: Pt) {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  if (Math.abs(d) < 1e-6) return null;
  const sa = a[0] * a[0] + a[1] * a[1];
  const sb = b[0] * b[0] + b[1] * b[1];
  const sc = c[0] * c[0] + c[1] * c[1];
  const cx = (sa * (b[1] - c[1]) + sb * (c[1] - a[1]) + sc * (a[1] - b[1])) / d;
  const cy = (sa * (c[0] - b[0]) + sb * (a[0] - c[0]) + sc * (b[0] - a[0])) / d;
  return { cx, cy, radius: Math.hypot(a[0] - cx, a[1] - cy) };
}

type Pt = [number, number];

/**
 * The paper of an open fan is a ring sector around the rivet. Its outer edge is the top outline of
 * the piece, so a circle is fitted to that outline with RANSAC: junk below the fan (shadow,
 * caption, table) and paper eaten by the backdrop fill are outliers and do not bend it. Null when
 * the piece is not shaped like a whole fan.
 */
export function fitLeaf(fan: Uint8Array, width: number, height: number): LeafFit | null {
  const outline: Pt[] = [];
  for (let x = 0; x < width; x += 1)
    for (let y = 0; y < height; y += 1)
      if (fan[y * width + x]) {
        outline.push([x + 0.5, y + 0.5]);
        break;
      }
  if (outline.length < 12) return null;
  // Deterministic pseudo-random picks, so a photo always gets the same cut.
  let seed = 2463534242;
  const pick = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return outline[(seed >>> 0) % outline.length]!;
  };
  let best: { cx: number; cy: number; radius: number } | null = null;
  let bestInliers = 0;
  for (let i = 0; i < 400; i += 1) {
    const c = circleOf(pick(), pick(), pick());
    if (!c || c.radius < width * 0.15 || c.radius > width * 1.5) continue;
    let inliers = 0;
    for (const [x, y] of outline)
      if (y < c.cy && Math.abs(Math.hypot(x - c.cx, y - c.cy) - c.radius) <= 1.5) inliers += 1;
    if (inliers > bestInliers) {
      bestInliers = inliers;
      best = c;
    }
  }
  if (!best) return null;
  const { cx, cy, radius } = best;
  // Opening: the outermost outline points still on the circle (a fan opens evenly both ways).
  let half = 0;
  for (const [x, y] of outline)
    if (y < cy && Math.abs(Math.hypot(x - cx, y - cy) - radius) <= 1.5)
      half = Math.max(half, Math.abs(Math.atan2(x - cx, cy - y)));
  const fit = { cx, cy, radius, half };
  if (half < (50 * Math.PI) / 180 || half > (100 * Math.PI) / 180) return null;
  // Enough of the arc must be found on the outline.
  // A whole fan: its arc stays inside the photo (a fan cut by the photo edge stays a photo).
  const steps = 24;
  for (let i = 0; i <= steps; i += 1) {
    const a = -half + (2 * half * i) / steps;
    const x = cx + radius * Math.sin(a);
    const y = cy - radius * Math.cos(a);
    if (x < 1 || x > width - 1 || y < 1 || y > height - 1) return null;
  }

  // Most of the paper band must already be in the piece (or, when pale paint was taken for the
  // backdrop, a clear arc and a good part of it); little may stick out beside the fan above the
  // rivet (a second fan, a basket: then it is a scene).
  let band = 0;
  let covered = 0;
  let area = 0;
  let beside = 0;
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const on = fan[y * width + x];
      const r = radiusOf(fit, x, y);
      const inAngle = Math.abs(angleOf(fit, x, y)) <= half;
      if (on) area += 1;
      if (on && y + 0.5 < cy && (r > radius + 1 || !inAngle)) beside += 1;
      if (r < radius * PAPER_INNER || r > radius || !inAngle) continue;
      band += 1;
      if (on) covered += 1;
    }
  const cover = band === 0 ? 0 : covered / band;
  const arc = bestInliers / (2 * radius * Math.sin(Math.min(half, Math.PI / 2)));
  if (cover < MIN_LEAF_COVER && !(arc >= CLEAR_ARC && cover >= MIN_EATEN_COVER)) return null;
  if (beside / area > MAX_BESIDE) return null;
  return fit;
}

/**
 * Shape the piece as the fan: inside the sector (paper and ribs) plus the handle and tassel under
 * the rivet; paper the backdrop fill took (pale paint next to a pale wall) is put back.
 */
function shapeLeaf(fan: Uint8Array, width: number, height: number, fit: LeafFit) {
  const handle = fit.radius * HANDLE_HALF_WIDTH;
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const p = y * width + x;
      const r = radiusOf(fit, x, y);
      const inSector = r <= fit.radius + 0.5 && Math.abs(angleOf(fit, x, y)) <= fit.half + 0.02;
      const inHandle = y + 0.5 >= fit.cy - handle && Math.abs(x + 0.5 - fit.cx) <= handle;
      if (!inSector && !inHandle) fan[p] = 0;
      else if (inSector && r >= fit.radius * PAPER_INNER && r <= fit.radius - 0.5) fan[p] = 1;
    }
  // Under the rivet only the handle end and the tassel hang, both narrower than the handle column:
  // a row spanning the whole column is wall, hand or table, and everything below it goes.
  const x0 = Math.max(0, Math.ceil(fit.cx - handle - 0.5));
  const x1 = Math.min(width - 1, Math.floor(fit.cx + handle - 0.5));
  const columns = x1 - x0 + 1;
  let blocked = false;
  for (let y = Math.max(0, Math.ceil(fit.cy + fit.radius * HANDLE_END)); y < height; y += 1) {
    let filled = 0;
    for (let x = x0; x <= x1; x += 1) filled += fan[y * width + x]!;
    const spans = fan[y * width + x0] && fan[y * width + x1];
    if (spans && filled >= columns * 0.8) blocked = true;
    if (blocked) for (let x = x0; x <= x1; x += 1) fan[y * width + x] = 0;
  }
  // Bits of the backdrop cut loose by the sector (a caption under the tassel) drop out.
  const kept = largestPiece(fan, width, height);
  fan.set(kept);
}

/** The largest 4-connected piece of a 0/1 mask. */
function largestPiece(mask: Uint8Array, width: number, height: number): Uint8Array {
  const n = width * height;
  const label = new Int32Array(n).fill(-1);
  const queue = new Int32Array(n);
  let best = -1;
  let bestSize = 0;
  for (let s = 0; s < n; s += 1) {
    if (!mask[s] || label[s] !== -1) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = s;
    label[s] = s;
    while (head < tail) {
      for (const q of neighbours(queue[head++]!, width, n)) {
        if (q < 0 || !mask[q] || label[q] !== -1) continue;
        label[q] = s;
        queue[tail++] = q;
      }
    }
    if (tail > bestSize) {
      bestSize = tail;
      best = s;
    }
  }
  const piece = new Uint8Array(n);
  if (best >= 0) for (let p = 0; p < n; p += 1) if (label[p] === best) piece[p] = 1;
  return piece;
}

/**
 * Pure: RGBA pixels → mask of the single fan on its backdrop, or null when the photo is a scene
 * (busy border, fan cut by the edge, nothing shaped like a fan in the middle).
 */
export function cutoutMask(
  data: ArrayLike<number>,
  width: number,
  height: number,
): CutoutMask | null {
  if (width < 16 || height < 16 || data.length < width * height * 4) return null;
  // Black bars (a video still) are not the backdrop: their black would eat black ribs.
  const bars = letterbox(data, width, height);
  if (bars.top === 0 && bars.bottom === 0) return cutoutInner(data, width, height);
  const h = height - bars.top - bars.bottom;
  if (h < 16) return null;
  const inner = cutoutInner(
    Array.prototype.slice.call(data, bars.top * width * 4, (bars.top + h) * width * 4) as number[],
    width,
    h,
  );
  if (!inner) return null;
  const alpha = new Uint8ClampedArray(width * height);
  alpha.set(inner.alpha, bars.top * width);
  return { alpha, box: { ...inner.box, y: inner.box.y + bars.top } };
}

/** Rows of near-black, even colour at the top and bottom (letterbox bars). */
export function letterbox(data: ArrayLike<number>, width: number, height: number) {
  const isBar = (y: number) => {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      if (Math.max(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0) > 24) return false;
    }
    return true;
  };
  let top = 0;
  while (top < height / 3 && isBar(top)) top += 1;
  let bottom = 0;
  while (bottom < height / 3 && isBar(height - 1 - bottom)) bottom += 1;
  // A dark backdrop is not a bar: bars only count when a few rows deep.
  return { top: top >= 3 ? top : 0, bottom: bottom >= 3 ? bottom : 0 };
}

function cutoutInner(data: ArrayLike<number>, width: number, height: number): CutoutMask | null {
  const border: number[] = [];
  for (let x = 0; x < width; x += 1) border.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y += 1) border.push(y * width, y * width + width - 1);
  const palette = borderPalette(data, border);
  if (palette.length === 0) return null;

  // A white paper fan on a white sheet leaks with the usual tolerance (only a faint shadow marks
  // its edge), so a tighter pass is tried when the first one finds no fan.
  for (const tolerance of TOLERANCES) {
    const fan = fanPiece(data, width, height, palette, border, tolerance);
    if (fan) return toMask(data, width, height, palette, fan, tolerance.max);
  }
  return null;
}

interface Tolerance {
  /** Largest RGB distance from a backdrop colour still counted as backdrop. */
  seed: number;
  /** Step between neighbouring pixels allowed while growing over a soft gradient (pale walls). */
  step: number;
  /** Hard cap: never grow into pixels this far from the backdrop colours. */
  max: number;
}

const TOLERANCES: Tolerance[] = [
  { seed: 30, step: 9, max: 64 },
  { seed: 8, step: 2, max: 16 },
];

const neighbours = (p: number, width: number, n: number) => {
  const x = p % width;
  return [
    p >= width ? p - width : -1,
    p + width < n ? p + width : -1,
    x > 0 ? p - 1 : -1,
    x < width - 1 ? p + 1 : -1,
  ];
};

function fanPiece(
  data: ArrayLike<number>,
  width: number,
  height: number,
  palette: Rgb[],
  border: number[],
  tol: Tolerance,
): Uint8Array | null {
  const n = width * height;
  // Grow the backdrop from the border: close to a backdrop colour, or a small step from an
  // already-backdrop neighbour (shading across a wall), never past the hard cap.
  const toBg = new Float32Array(n);
  for (let p = 0; p < n; p += 1) toBg[p] = nearest(data, p * 4, palette);
  const isBg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  for (const p of border) {
    if (!isBg[p] && toBg[p]! <= tol.seed) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  }
  if (tail / border.length < MIN_BORDER_SHARE) return null;
  while (head < tail) {
    const p = queue[head++]!;
    const own: Rgb = [data[p * 4] ?? 0, data[p * 4 + 1] ?? 0, data[p * 4 + 2] ?? 0];
    for (const q of neighbours(p, width, n)) {
      if (q < 0 || isBg[q]) continue;
      if (toBg[q]! <= tol.seed || (toBg[q]! <= tol.max && dist(data, q * 4, own) <= tol.step)) {
        isBg[q] = 1;
        queue[tail++] = q;
      }
    }
  }

  // Keep the largest foreground piece (the fan with its handle and tassel); logos, watermarks and
  // captions in the corners are separate islands and drop out. White paper inside the fan that the
  // fill could not reach belongs to the piece and stays.
  for (let p = 0; p < n; p += 1) isBg[p] = isBg[p] ? 0 : 1;
  const fan = largestPiece(isBg, width, height);
  const fit = fitLeaf(fan, width, height);
  if (!fit) return null;
  shapeLeaf(fan, width, height, fit);
  let area = 0;
  for (let p = 0; p < n; p += 1) area += fan[p]!;
  const share = area / n;
  if (share < MIN_FAN_SHARE || share > MAX_FAN_SHARE) return null;
  return edgeCover(fan, width, height) <= MAX_EDGE_COVER ? fan : null;
}

/** Largest share of one image edge covered by the piece. A fan photographed whole touches the
 * edges at most with its tips or handle; a piece lying along an edge is wall or table that the
 * backdrop fill could not take (shadow, caption), not a fan alone. */
function edgeCover(fan: Uint8Array, width: number, height: number) {
  let top = 0;
  let bottom = 0;
  let left = 0;
  let right = 0;
  for (let x = 0; x < width; x += 1) {
    top += fan[x]!;
    bottom += fan[(height - 1) * width + x]!;
  }
  for (let y = 0; y < height; y += 1) {
    left += fan[y * width]!;
    right += fan[y * width + width - 1]!;
  }
  return Math.max(top / width, bottom / width, left / height, right / height);
}

function toMask(
  data: ArrayLike<number>,
  width: number,
  height: number,
  palette: Rgb[],
  fan: Uint8Array,
  max: number,
): CutoutMask {
  const n = width * height;
  const alpha = new Uint8ClampedArray(n);
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let p = 0; p < n; p += 1) {
    if (!fan[p]) continue;
    alpha[p] = 255;
    const x = p % width;
    const y = (p - x) / width;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  // Soft edge: fan pixels touching the backdrop fade by how close they are to its colours.
  for (let p = 0; p < n; p += 1) {
    if (!fan[p] || neighbours(p, width, n).every((q) => q < 0 || fan[q])) continue;
    const d = nearest(data, p * 4, palette);
    alpha[p] = Math.round(255 * Math.min(1, Math.max(0.35, d / max)));
  }
  return { alpha, box: { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 } };
}

/** Where the cut-out photo sits in the 3:2 leaf box, in leaf-width units (1 = leaf width). */
export interface CutoutPlacement {
  /** Width, left and top of the whole photo. */
  width: number;
  left: number;
  top: number;
  /** Top of the fan, as a share of the leaf height (where the string ties on). */
  tie: number;
}

/**
 * Pure: scale the photo so its fan fits the leaf box (full width, or full height for a tall fan),
 * centred, standing on the bottom edge like the clipped leaves around it.
 */
export function placeCutout(
  photo: { width: number; height: number },
  box: CutoutMask['box'],
  aspect: number,
): CutoutPlacement {
  const ratio = photo.width / photo.height;
  const bx = box.x / photo.width;
  const by = box.y / photo.height;
  const bw = box.width / photo.width;
  const bh = box.height / photo.height;
  const leafHeight = 1 / aspect;
  const boxAspect = (bw * ratio) / bh;
  const width = boxAspect >= aspect ? 1 / bw : (leafHeight / bh) * ratio;
  const height = width / ratio;
  const left = 0.5 - (bx + bw / 2) * width;
  const top = leafHeight - (by + bh) * height;
  return { width, left, top, tie: (top + by * height) / leafHeight };
}

export interface Cutout {
  /** Blob URL of the alpha mask (PNG, same size as the photo it was read from). */
  mask: string;
  placement: CutoutPlacement;
}

const cache = new Map<string, Promise<Cutout | null>>();
const known = new Map<string, Cutout | null>();

/** Result already computed for this photo (sync, so a remounted fan does not flicker). */
export function knownCutout(url: string): Cutout | null | undefined {
  return known.get(url);
}

/** Read a thumbnail and cut its fan out (cached per URL). Null for scenes or unreadable photos. */
export function loadCutout(url: string, aspect: number): Promise<Cutout | null> {
  const pending = cache.get(url);
  if (pending) return pending;
  const promise = new Promise<Cutout | null>((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => {
      try {
        const { naturalWidth: width, naturalHeight: height } = image;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) return resolve(null);
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, width, height);
        const cut = cutoutMask(pixels.data, width, height);
        if (!cut) return resolve(null);
        // The mask: white with the fan's alpha. mask-image reads the alpha channel.
        for (let p = 0; p < width * height; p += 1) {
          pixels.data[p * 4] = 255;
          pixels.data[p * 4 + 1] = 255;
          pixels.data[p * 4 + 2] = 255;
          pixels.data[p * 4 + 3] = cut.alpha[p]!;
        }
        context.putImageData(pixels, 0, 0);
        canvas.toBlob((blob) => {
          if (!blob) return resolve(null);
          resolve({
            mask: URL.createObjectURL(blob),
            placement: placeCutout({ width, height }, cut.box, aspect),
          });
        }, 'image/png');
      } catch {
        // A cross-origin photo without CORS taints the canvas: keep the leaf clip.
        resolve(null);
      }
    };
    image.onerror = () => resolve(null);
    image.src = url;
  });
  cache.set(url, promise);
  void promise.then((value) => known.set(url, value));
  return promise;
}
