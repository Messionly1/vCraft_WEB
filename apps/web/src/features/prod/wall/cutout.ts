// "Quạt tách nền" (SCR-04 fan wall): many workshop photos already show one whole fan on a plain
// studio background (white sheet, pale wall). Clipping such a photo to the fan leaf shows a fan
// inside a fan, so those photos hang as the fan itself: the background is removed in the browser
// (no server work, the contract is frozen) and only the fan is drawn. Scenes and close-ups (fans
// cut by the photo edge, people, many fans) keep the leaf clip.

export interface CutoutMask {
  /** Alpha 0..255 per pixel (row-major, width × height). */
  alpha: Uint8ClampedArray;
  /** Bounding box of the fan, in pixels. */
  box: { x: number; y: number; width: number; height: number };
}

/** Background must be pale: average lightness of the border (0..255). */
const MIN_BACKGROUND_LIGHT = 150;
/** Share of the border that must be background. */
const MIN_BORDER_SHARE = 0.6;
/** Share of the picture the fan itself must cover (else it is a speck, not a product shot). */
const MIN_FAN_SHARE = 0.18;
const MAX_FAN_SHARE = 0.9;
/** Largest share of one image edge the fan may lie along. */
const MAX_EDGE_COVER = 0.8;

const dist = (data: ArrayLike<number>, i: number, r: number, g: number, b: number) =>
  Math.max(
    Math.abs((data[i] ?? 0) - r),
    Math.abs((data[i + 1] ?? 0) - g),
    Math.abs((data[i + 2] ?? 0) - b),
  );

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

type Pt = [number, number];
const cross = (o: Pt, a: Pt, b: Pt) =>
  (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

function convexHull(points: Pt[]): Pt[] {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  const lower: Pt[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= 0)
      lower.pop();
    lower.push(p);
  }
  const upper: Pt[] = [];
  for (const p of pts.reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= 0)
      upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/**
 * The paper of an open fan is a circular sector under 180°, so it is convex down to its two tips.
 * Pale paint near a pale wall can be eaten by the background fill; filling the convex hull of the
 * fan above the tips puts it back. Handle, ribs and tassel below the tips are left as found.
 */
export function fillLeaf(fan: Uint8Array, width: number, height: number) {
  const rows: Array<[number, number] | null> = [];
  let widest = 0;
  for (let y = 0; y < height; y += 1) {
    let lo = -1;
    let hi = -1;
    for (let x = 0; x < width; x += 1) {
      if (!fan[y * width + x]) continue;
      if (lo < 0) lo = x;
      hi = x;
    }
    rows.push(lo < 0 ? null : [lo, hi]);
    if (lo >= 0) widest = Math.max(widest, hi - lo + 1);
  }
  let tips = -1;
  for (let y = 0; y < height; y += 1) {
    const row = rows[y];
    if (row && row[1] - row[0] + 1 >= widest * 0.9) tips = y;
  }
  if (tips < 0) return;
  const points: Pt[] = [];
  for (let y = 0; y <= tips; y += 1) {
    const row = rows[y];
    if (row) points.push([row[0], y], [row[1] + 1, y]);
  }
  const hull = convexHull(points);
  for (let y = 0; y <= tips; y += 1) {
    const c = y + 0.5;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < hull.length; i += 1) {
      const a = hull[i]!;
      const b = hull[(i + 1) % hull.length]!;
      if ((a[1] <= c && b[1] >= c) || (b[1] <= c && a[1] >= c)) {
        const x =
          a[1] === b[1]
            ? Math.min(a[0], b[0])
            : a[0] + ((c - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
        const x2 = a[1] === b[1] ? Math.max(a[0], b[0]) : x;
        lo = Math.min(lo, x);
        hi = Math.max(hi, x2);
      }
    }
    if (!Number.isFinite(lo)) continue;
    for (let x = Math.max(0, Math.ceil(lo)); x < Math.min(width, Math.floor(hi)); x += 1)
      fan[y * width + x] = 1;
  }
}

/**
 * Pure: RGBA pixels → mask of the single fan on a plain background, or null when the photo is a
 * scene (busy or dark border, fan cut by the edge, nothing big enough in the middle).
 */
export function cutoutMask(
  data: ArrayLike<number>,
  width: number,
  height: number,
): CutoutMask | null {
  const n = width * height;
  if (width < 16 || height < 16 || data.length < n * 4) return null;

  // Background colour: median of the border pixels.
  const border: number[] = [];
  for (let x = 0; x < width; x += 1) border.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y += 1) border.push(y * width, y * width + width - 1);
  const bg = [0, 1, 2].map((c) => median(border.map((p) => data[p * 4 + c] ?? 0))) as [
    number,
    number,
    number,
  ];
  if ((bg[0] + bg[1] + bg[2]) / 3 < MIN_BACKGROUND_LIGHT) return null;

  // A white paper fan on a white sheet leaks with the usual tolerance (only a faint shadow marks
  // its edge), so a tighter pass is tried when the first one finds no fan.
  for (const tolerance of TOLERANCES) {
    const fan = fanPiece(data, width, height, bg, border, tolerance);
    if (fan) return toMask(data, width, height, bg, fan, tolerance.max);
  }
  return null;
}

interface Tolerance {
  /** Largest RGB distance from the background colour still counted as background. */
  seed: number;
  /** Step between neighbouring pixels allowed while growing over a soft gradient (pale walls). */
  step: number;
  /** Hard cap: never grow into pixels this far from the background colour. */
  max: number;
}

const TOLERANCES: Tolerance[] = [
  { seed: 34, step: 9, max: 70 },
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
  bg: [number, number, number],
  border: number[],
  tol: Tolerance,
): Uint8Array | null {
  const n = width * height;
  // Grow the background from the border: close to the background colour, or a small step from an
  // already-background neighbour (shading across a wall), never past the hard cap.
  const isBg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  for (const p of border) {
    if (!isBg[p] && dist(data, p * 4, ...bg) <= tol.seed) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  }
  if (tail / border.length < MIN_BORDER_SHARE) return null;
  while (head < tail) {
    const p = queue[head++]!;
    const i = p * 4;
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    for (const q of neighbours(p, width, n)) {
      if (q < 0 || isBg[q]) continue;
      const toBg = dist(data, q * 4, ...bg);
      if (toBg <= tol.seed || (toBg <= tol.max && dist(data, q * 4, r, g, b) <= tol.step)) {
        isBg[q] = 1;
        queue[tail++] = q;
      }
    }
  }

  // Keep the largest foreground piece (the fan with its handle and tassel); logos, watermarks and
  // captions in the corners are separate islands and drop out.
  const label = new Int32Array(n).fill(-1);
  let best = -1;
  let bestSize = 0;
  for (let s = 0; s < n; s += 1) {
    if (isBg[s] || label[s] !== -1) continue;
    head = 0;
    tail = 0;
    queue[tail++] = s;
    label[s] = s;
    while (head < tail) {
      for (const q of neighbours(queue[head++]!, width, n)) {
        if (q < 0 || isBg[q] || label[q] !== -1) continue;
        label[q] = s;
        queue[tail++] = q;
      }
    }
    if (tail > bestSize) {
      bestSize = tail;
      best = s;
    }
  }
  if (best < 0) return null;
  // White paper inside the fan that the fill could not reach belongs to the fan piece and stays.
  const fan = new Uint8Array(n);
  for (let p = 0; p < n; p += 1) if (label[p] === best) fan[p] = 1;
  fillLeaf(fan, width, height);
  let area = 0;
  for (let p = 0; p < n; p += 1) area += fan[p]!;
  const share = area / n;
  if (share < MIN_FAN_SHARE || share > MAX_FAN_SHARE) return null;
  return edgeCover(fan, width, height) <= MAX_EDGE_COVER ? fan : null;
}

/** Largest share of one image edge covered by the piece. A fan photographed whole touches the
 * edges at most with its tips or handle; a piece lying along an edge is wall or table that the
 * background fill could not take (shadow, caption), not a fan alone. */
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
  bg: [number, number, number],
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
  // Soft edge: fan pixels touching the background fade by how close they are to its colour.
  for (let p = 0; p < n; p += 1) {
    if (!fan[p] || neighbours(p, width, n).every((q) => q < 0 || fan[q])) continue;
    const d = dist(data, p * 4, ...bg);
    alpha[p] = Math.round(255 * Math.min(1, Math.max(0.25, d / max)));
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
