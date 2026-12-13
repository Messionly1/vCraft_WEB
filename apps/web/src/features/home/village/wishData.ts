// "Gửi lời theo gió" (SCR-01 closing scene): pure helpers. Wishes stay on the visitor's device only
// (no API for them: the contract is frozen), at most MAX_WISHES, newest last.

export const WISH_MAX_LENGTH = 60;
export const MAX_WISHES = 12;
const STORAGE_KEY = 'vc-wish-fans';

export type Wish = { id: string; text: string; at: number };

/** Trim, collapse spaces and cut to the limit; empty means nothing to send. */
export function cleanWish(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, WISH_MAX_LENGTH).trim();
}

/**
 * Lines brushed on the fan leaf: one line up to 20 characters, otherwise two lines split at a space a
 * little past the middle, so the outer (longer) arc carries the longer half. A long word is cut.
 */
export function wishLines(text: string): string[] {
  const clean = cleanWish(text);
  if (clean.length <= 20) return clean ? [clean] : [];
  const aim = clean.length * 0.54;
  let cut = -1;
  for (let i = 0; i < clean.length; i += 1) {
    if (clean[i] === ' ' && (cut < 0 || Math.abs(i - aim) < Math.abs(cut - aim))) cut = i;
  }
  if (cut < 0) cut = Math.round(aim);
  return [clean.slice(0, cut).trim(), clean.slice(cut).trim()].filter(Boolean);
}

/** Arc radii (SVG units) the lines sit on: one line in the middle of the leaf, two lines either side. */
export function wishRadii(count: number): number[] {
  return count > 1 ? [168, 132] : [150];
}

/**
 * Brush size per line so it fills its arc without running past it: the arc spans `spanDeg` degrees at
 * the line's radius, a brush character is about 0.5 em wide; capped so short wishes stay elegant.
 */
export function wishFontSizes(lines: string[], spanDeg = 112): number[] {
  const radii = wishRadii(lines.length);
  const cap = lines.length > 1 ? 34 : 44;
  return lines.map((line, i) => {
    const arc = ((radii[i] ?? 150) * spanDeg * Math.PI) / 180;
    return Math.round(Math.min(cap, arc / (Math.max(line.length, 1) * 0.5)));
  });
}

/**
 * Where the n-th little fan rests in the sky, in % of the sky box: a loose golden-angle cloud around the
 * moon, kept inside the box and above the hills.
 */
export function wishSpot(
  index: number,
  moon: { x: number; y: number } = { x: 72, y: 29 },
): { x: number; y: number } {
  const angle = index * 2.39996; // golden angle in radians
  const radius = 9 + (index % 4) * 3.2 + Math.floor(index / 4) * 2.4;
  const x = moon.x + Math.cos(angle) * radius * 1.15;
  const y = moon.y + Math.sin(angle) * radius * 0.9;
  return {
    x: Math.round(Math.min(94, Math.max(6, x)) * 10) / 10,
    y: Math.round(Math.min(48, Math.max(5, y)) * 10) / 10,
  };
}

function storage(): Storage | undefined {
  try {
    return globalThis.localStorage ?? undefined;
  } catch {
    return undefined;
  }
}

export function readWishes(): Wish[] {
  try {
    const raw = storage()?.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Wish =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as Wish).id === 'string' &&
          typeof (item as Wish).text === 'string' &&
          typeof (item as Wish).at === 'number',
      )
      .map((wish) => ({ ...wish, text: cleanWish(wish.text) }))
      .filter(({ text }) => text)
      .slice(-MAX_WISHES);
  } catch {
    return [];
  }
}

/** Add a wish (oldest dropped past the limit) and save; storage errors keep it for this visit only. */
export function addWish(wishes: Wish[], text: string, now = Date.now()): Wish[] {
  const clean = cleanWish(text);
  if (!clean) return wishes;
  const next = [
    ...wishes,
    { id: `${now.toString(36)}-${wishes.length}`, text: clean, at: now },
  ].slice(-MAX_WISHES);
  saveWishes(next);
  return next;
}

export function saveWishes(wishes: Wish[]) {
  try {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(wishes));
  } catch {
    /* blocked or full: the fans still fly for this visit */
  }
}

/** Ready-made wishes the visitor can tap instead of typing. */
export const WISH_IDEAS = [
  'Bình an cho cả nhà',
  'Làng nghề mãi giữ lửa',
  'Năm mới thuận buồm xuôi gió',
  'Mong được về Chàng Sơn làm quạt',
];

const r1 = (v: number) => Math.round(v * 10) / 10 + 0; // + 0 folds -0 into 0

export type FlightFrame = { x: number; y: number; turn: number; scale: number; opacity: number };

/**
 * The wind-ride from the stage to the moon, sampled into `steps + 1` frames (linear timing between
 * them): an eased curve that rises first and then sweeps across, with a sway that dies out as the
 * fan nears its spot, a tilt that leans into each sway, and a fade over the last few frames.
 */
export function flightFrames(dx: number, dy: number, endScale: number, steps = 36): FlightFrame[] {
  const cx = -0.12 * dx;
  const cy = 0.72 * dy;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const e = (1 - Math.cos(Math.PI * t)) / 2;
    const calm = 1 - e;
    const sway = 52 * Math.sin(e * Math.PI * 3) * calm;
    return {
      x: r1(2 * calm * e * cx + e * e * dx + sway),
      y: r1(2 * calm * e * cy + e * e * dy),
      turn: r1(15 * Math.cos(e * Math.PI * 3) * calm * Math.min(1, t * 6)),
      scale: Math.round((1 + (endScale - 1) * Math.pow(e, 0.85)) * 1000) / 1000,
      opacity: t > 0.94 ? Math.round(((1 - t) / 0.06) * 100) / 100 : 1,
    };
  });
}
