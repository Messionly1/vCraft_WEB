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
  const grey = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    grey[i] = (0.299 * data[i * 4]! + 0.587 * data[i * 4 + 1]! + 0.114 * data[i * 4 + 2]!) / 255;
  }
  // Paper RGB and ink RGB.
  const paper = [243, 234, 213];
  const ink = [43, 33, 24];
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
        const g = (dx: number, dy: number) => grey[i + dy * w + dx]!;
        const gx = -g(-1, -1) - 2 * g(-1, 0) - g(-1, 1) + g(1, -1) + 2 * g(1, 0) + g(1, 1);
        const gy = -g(-1, -1) - 2 * g(0, -1) - g(1, -1) + g(-1, 1) + 2 * g(0, 1) + g(1, 1);
        edge = Math.min(1, Math.hypot(gx, gy) * 1.6);
      }
      // Ink where the edges are, a pencil wash in the dark parts, and a little paper grain.
      const wash = Math.max(0, 0.55 - grey[i]!) * 0.5;
      const amount = Math.min(0.92, edge ** 1.3 + wash) * (0.88 + rand() * 0.12);
      const grain = (rand() - 0.5) * 10;
      for (let c = 0; c < 3; c++) {
        data[i * 4 + c] = paper[c]! + (ink[c]! - paper[c]!) * amount + grain;
      }
      data[i * 4 + 3] = 255;
    }
  }
}
