// Giờ trong ngày của làng (TASK-MAP-01, FR-MAP-03): bản đồ đổi màu trời theo giờ Việt Nam,
// và có thể "xem làng lúc…" một giờ khác. Giờ mở cửa vẫn tính bằng `isOpenNow`.

const VN_OFFSET = 7 * 60 * 60 * 1000;
const DAY_MIN = 24 * 60;

/** Minutes since midnight, Vietnam time (UTC+7, no DST), whatever the device's zone. */
export function vnMinutes(date: Date) {
  const t = new Date(date.getTime() + VN_OFFSET);
  return t.getUTCHours() * 60 + t.getUTCMinutes();
}

/** The same Vietnamese day as `base`, at `minutes` past midnight Vietnam time. */
export function atVnMinutes(base: Date, minutes: number) {
  const t = new Date(base.getTime() + VN_OFFSET);
  const midnight = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - VN_OFFSET;
  const m = ((Math.round(minutes) % DAY_MIN) + DAY_MIN) % DAY_MIN;
  return new Date(midnight + m * 60_000);
}

export function formatClock(minutes: number) {
  const m = ((Math.round(minutes) % DAY_MIN) + DAY_MIN) % DAY_MIN;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Linear interpolation through `[minute, value]` points (sorted, covering 0 … 1440). */
function ramp(minutes: number, points: readonly (readonly [number, number])[]) {
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i]!;
    const [x0, y0] = points[i - 1]!;
    if (minutes <= x1) return y0 + ((y1 - y0) * (minutes - x0)) / (x1 - x0 || 1);
  }
  return points[points.length - 1]![1];
}

export interface Sky {
  /** 0 = full day, 1 = deep night. */
  night: number;
  /** 0 … 1: warm low sun (dawn and dusk). */
  glow: number;
  /** Lanterns are lit once it is getting dark. */
  lit: boolean;
  label: string;
}

const NIGHT = [
  [0, 1],
  [300, 1], // 05:00
  [390, 0], // 06:30
  [1050, 0], // 17:30
  [1170, 1], // 19:30
  [1440, 1],
] as const;
const GLOW = [
  [0, 0],
  [300, 0],
  [345, 0.8], // 05:45 dawn
  [450, 0],
  [990, 0],
  [1080, 1], // 18:00 sunset
  [1170, 0],
  [1440, 0],
] as const;

export function skyAt(minutes: number): Sky {
  const m = ((minutes % DAY_MIN) + DAY_MIN) % DAY_MIN;
  const night = ramp(m, NIGHT);
  const glow = ramp(m, GLOW);
  return { night, glow, lit: night >= 0.25, label: dayPart(m) };
}

function dayPart(m: number) {
  if (m < 240) return 'Đêm khuya';
  if (m < 360) return 'Tờ mờ sáng';
  if (m < 660) return 'Buổi sáng';
  if (m < 780) return 'Buổi trưa';
  if (m < 1020) return 'Buổi chiều';
  if (m < 1140) return 'Hoàng hôn';
  if (m < 1320) return 'Buổi tối';
  return 'Đêm khuya';
}

/** CSS filter for the map tiles: old paper by day, dimmer and greyer after dark. */
export function tileFilter({ night, glow }: Sky) {
  const r = (n: number) => Math.round(n * 100) / 100;
  return [
    `sepia(${r(0.38 + glow * 0.2 - night * 0.18)})`,
    `saturate(${r(1.15 + glow * 0.2 - night * 0.55)})`,
    `hue-rotate(${Math.round(-10 - glow * 8)}deg)`,
    `contrast(${r(0.96 + night * 0.08)})`,
    `brightness(${r(1.03 - glow * 0.05 - night * 0.38)})`,
  ].join(' ');
}
