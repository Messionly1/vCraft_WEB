// "Thổi bụi thời gian" (SCR-01): phần thuần của lớp giấy nháp phủ lên ảnh, để kiểm thử được.
// Lớp phủ là bản phác thảo nét mực dựng từ chính bức ảnh (lọc Sobel), gió từ con trỏ thổi bay dần.

/** Gust strength 0…1 from pointer speed in CSS px per ms; slow moves do not blow. */
export function gustStrength(speed: number) {
  return Math.min(1, Math.max(0, (speed - 0.45) / 2.2));
}

/** Radius (CSS px) of paper blown away by a gust of the given strength. */
export function gustRadius(strength: number) {
  return 26 + strength * 84;
}

/** Share of the overlay already blown away, from an RGBA buffer sampled every `step` pixels. */
export function clearedShare(data: Uint8ClampedArray, step = 16) {
  let seen = 0;
  let clear = 0;
  for (let i = 3; i < data.length; i += 4 * step) {
    seen++;
    if (data[i]! < 40) clear++;
  }
  return seen ? clear / seen : 0;
}

/** Once this much is gone, the rest of the draft paper flies off by itself. */
export const CLEAR_AT = 0.5;

/**
 * Pen sketch of an image: Sobel edges as ink lines plus a light wash for the shadows,
 * on warm draft paper. Works in place on an RGBA buffer of size w × h.
 */
export function sketch(data: Uint8ClampedArray, w: number, h: number) {
  const steps = sketchSteps(data, w, h);
  while (!steps.next().done);
}

/**
 * The same sketch, a band of `rows` rows per step, so the caller can spread ~1 M pixels over
 * several short tasks instead of one long freeze (it was ~0.6 s on a 4× slowed CPU).
 */
export function* sketchSteps(data: Uint8ClampedArray, w: number, h: number, rows = 32) {
  const grey = new Float32Array(w * h);
  // The grey pass is sliced too (4× the rows: it is lighter than the edge pass).
  for (let y = 0; y < h; y++) {
    for (let i = y * w, end = i + w; i < end; i++) {
      grey[i] = (0.299 * data[i * 4]! + 0.587 * data[i * 4 + 1]! + 0.114 * data[i * 4 + 2]!) / 255;
    }
    if ((y + 1) % (rows * 4) === 0) yield;
  }
  // Paper RGB and ink RGB.
  const p0 = 243;
  const p1 = 234;
  const p2 = 213;
  const d0 = 43 - p0;
  const d1 = 33 - p1;
  const d2 = 24 - p2;
  let seed = 11;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let edge = 0;
      if (x > 0 && y > 0 && x < w - 1 && y < h - 1) {
        const up = i - w;
        const down = i + w;
        const a = grey[up - 1]!;
        const b = grey[up]!;
        const c = grey[up + 1]!;
        const d = grey[i - 1]!;
        const f = grey[i + 1]!;
        const g = grey[down - 1]!;
        const hh = grey[down]!;
        const k = grey[down + 1]!;
        const gx = c + 2 * f + k - a - 2 * d - g;
        const gy = g + 2 * hh + k - a - 2 * b - c;
        edge = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 1.6);
      }
      // Ink where the edges are, a pencil wash in the dark parts, and a little paper grain.
      const wash = Math.max(0, 0.55 - grey[i]!) * 0.5;
      const amount = Math.min(0.92, Math.pow(edge, 1.3) + wash) * (0.88 + rand() * 0.12);
      const grain = (rand() - 0.5) * 10;
      const o = i * 4;
      data[o] = p0 + d0 * amount + grain;
      data[o + 1] = p1 + d1 * amount + grain;
      data[o + 2] = p2 + d2 * amount + grain;
      data[o + 3] = 255;
    }
    if ((y + 1) % rows === 0) yield;
  }
}
