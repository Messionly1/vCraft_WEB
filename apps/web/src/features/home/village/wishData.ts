// "Thả đèn gửi lời chúc" (SCR-01 closing scene): pure helpers. Wishes stay on the visitor's device only
// (no API for them: the contract is frozen), at most MAX_WISHES, newest last.

export const WISH_MAX_LENGTH = 60;
export const MAX_WISHES = 12;
const STORAGE_KEY = 'vc-wish-lanterns';

export type Wish = { id: string; text: string; at: number };

/** Trim, collapse spaces and cut to the limit; empty means nothing to send. */
export function cleanWish(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, WISH_MAX_LENGTH).trim();
}

/**
 * Lines brushed on the fan leaf: one line up to 24 characters, otherwise two lines split at the space
 * nearest the middle (a long word is cut in half), outer line first.
 */
export function wishLines(text: string): string[] {
  const clean = cleanWish(text);
  if (clean.length <= 24) return clean ? [clean] : [];
  const middle = clean.length / 2;
  let cut = -1;
  for (let i = 0; i < clean.length; i += 1) {
    if (clean[i] === ' ' && (cut < 0 || Math.abs(i - middle) < Math.abs(cut - middle))) cut = i;
  }
  if (cut < 0) cut = Math.round(middle);
  return [clean.slice(0, cut).trim(), clean.slice(cut).trim()].filter(Boolean);
}

/** Brush size (SVG units) for the longest line, so short wishes are large and long ones still fit. */
export function wishFontSize(lines: string[]): number {
  const longest = Math.max(0, ...lines.map((line) => line.length));
  if (longest <= 10) return 30;
  if (longest <= 16) return 25;
  if (longest <= 24) return 20;
  return 17;
}

/**
 * Where the n-th lantern rests in the sky, in % of the sky box: a loose golden-angle cloud around the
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
    /* blocked or full: the lanterns still fly for this visit */
  }
}

/** Ready-made wishes the visitor can tap instead of typing. */
export const WISH_IDEAS = [
  'Bình an cho cả nhà',
  'Làng nghề mãi giữ lửa',
  'Năm mới thuận buồm xuôi gió',
  'Mong được về Chàng Sơn làm quạt',
];
