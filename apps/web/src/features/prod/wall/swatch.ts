// Main colour of a product photo, read in the browser from the 300 px thumbnail (fan wall,
// "Xếp theo màu"). No server work: the list API has no colour field and the contract is frozen.

export interface Swatch {
  /** Main hue in degrees, or null when the photo is mostly neutral (white, black, grey, brown paper). */
  hue: number | null;
  /** Average lightness 0..1 of the counted pixels. */
  light: number;
  /** CSS colour of the main hue (average of its pixels). */
  css: string;
}

const BINS = 24;
/** Share of colourful weight under which a photo counts as neutral. */
const MIN_CHROMA = 0.12;

function rgbToHsl(r: number, g: number, b: number) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}

/** Pure: RGBA pixels → swatch. Ignores transparent, near-white and near-black pixels. */
export function swatchFromPixels(data: ArrayLike<number>): Swatch {
  const weight = new Array<number>(BINS).fill(0);
  const sums = Array.from({ length: BINS }, () => [0, 0, 0, 0]);
  let pixels = 0;
  let lightSum = 0;
  let colourful = 0;
  const all = [0, 0, 0];
  for (let i = 0; i + 3 < data.length; i += 4) {
    if ((data[i + 3] ?? 0) < 128) continue;
    const r = (data[i] ?? 0) / 255;
    const g = (data[i + 1] ?? 0) / 255;
    const b = (data[i + 2] ?? 0) / 255;
    const { h, s, l } = rgbToHsl(r, g, b);
    pixels += 1;
    lightSum += l;
    all[0]! += r;
    all[1]! += g;
    all[2]! += b;
    if (l > 0.93 || l < 0.07) continue;
    // Chroma-weighted: vivid mid-light pixels speak for the photo, pale or dark ones barely.
    const w = s * (1 - Math.abs(2 * l - 1));
    if (w < 0.08) continue;
    const bin = Math.floor(h / (360 / BINS)) % BINS;
    weight[bin]! += w;
    const sum = sums[bin]!;
    sum[0]! += r * w;
    sum[1]! += g * w;
    sum[2]! += b * w;
    sum[3]! += w;
    colourful += w;
  }
  const toCss = (r: number, g: number, b: number) =>
    `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`;
  if (pixels === 0) return { hue: null, light: 0.5, css: 'rgb(128 128 128)' };
  const light = lightSum / pixels;
  if (colourful / pixels < MIN_CHROMA) {
    return { hue: null, light, css: toCss(all[0]! / pixels, all[1]! / pixels, all[2]! / pixels) };
  }
  // Peak of the histogram smoothed with its two neighbours (hue wraps around).
  let best = 0;
  let bestScore = -1;
  for (let i = 0; i < BINS; i += 1) {
    const score = weight[i]! + 0.5 * (weight[(i + BINS - 1) % BINS]! + weight[(i + 1) % BINS]!);
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  const picked = [(best + BINS - 1) % BINS, best, (best + 1) % BINS].map((i) => sums[i]!);
  const total = picked.reduce((acc, s) => acc + s[3]!, 0);
  const r = picked.reduce((acc, s) => acc + s[0]!, 0) / total;
  const g = picked.reduce((acc, s) => acc + s[1]!, 0) / total;
  const b = picked.reduce((acc, s) => acc + s[2]!, 0) / total;
  return { hue: rgbToHsl(r, g, b).h, light, css: toCss(r, g, b) };
}

/** Sort key: reds first (hue rotated so crimson ~345° leads), then round the wheel; neutrals last, light → dark. */
export function colourKey(swatch: Swatch | null | undefined) {
  if (!swatch) return 1000;
  if (swatch.hue === null) return 400 + (1 - swatch.light) * 100;
  return (swatch.hue + 20) % 360;
}

/** Stable sort by colour; items without a swatch keep their order at the end. */
export function sortByColour<T>(items: T[], swatchOf: (item: T) => Swatch | null | undefined) {
  return items
    .map((item, index) => ({ item, index, key: colourKey(swatchOf(item)) }))
    .sort((a, b) => a.key - b.key || a.index - b.index)
    .map(({ item }) => item);
}

const cache = new Map<string, Promise<Swatch | null>>();
const SAMPLE = 32;

/** Load a thumbnail and read its swatch (cached per URL). Resolves null when the image cannot be read. */
export function loadSwatch(url: string): Promise<Swatch | null> {
  const known = cache.get(url);
  if (known) return known;
  const promise = new Promise<Swatch | null>((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = SAMPLE;
        canvas.height = SAMPLE;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) return resolve(null);
        context.drawImage(image, 0, 0, SAMPLE, SAMPLE);
        resolve(swatchFromPixels(context.getImageData(0, 0, SAMPLE, SAMPLE).data));
      } catch {
        // A cross-origin image without CORS taints the canvas: no colour, keep the order.
        resolve(null);
      }
    };
    image.onerror = () => resolve(null);
    image.src = url;
  });
  cache.set(url, promise);
  return promise;
}
