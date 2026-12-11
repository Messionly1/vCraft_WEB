// "Sân phơi quạt" (SCR-24 Lô của tôi): every batch is a fan standing on the brick yard, opened as far
// as its production log has come. Pure helpers here so they can be unit-tested without a DOM.

/** Number of template stages (FR-BATCH-03, seed `STAGES`). */
export const STAGE_COUNT = 9;

/** Opening angle of a fully opened fan, in degrees. */
export const FULL_SPAN = 150;

/** Share of the fan that is open: one fold per logged milestone, out of the 9 template stages. */
export function yardOpenness(milestoneCount: number, completed: boolean) {
  if (completed) return 1;
  return Math.min(Math.max(milestoneCount, 0), STAGE_COUNT) / STAGE_COUNT;
}

/** Folds that have paper on them (logged), and folds still stacked behind the guard stick. */
export function yardFolds(milestoneCount: number, completed: boolean) {
  const open = completed
    ? Math.max(STAGE_COUNT, milestoneCount)
    : Math.min(Math.max(milestoneCount, 0), STAGE_COUNT);
  return { open, waiting: completed ? 0 : STAGE_COUNT - open };
}

/** Hours and minutes of a moment in Vietnam (UTC+7, no daylight saving). */
export function vietnamClock(now: Date) {
  const minutes = (now.getUTCHours() * 60 + now.getUTCMinutes() + 7 * 60) % (24 * 60);
  return { hour: Math.floor(minutes / 60), minute: minutes % 60, minutes };
}

export interface Sun {
  /** true between 6:00 and 18:00. */
  day: boolean;
  /** 0 at sunrise, 0.5 at noon, 1 at sunset; clamped outside the day. */
  arc: number;
  /** Horizontal skew of the fan shadows in degrees: sun in the east throws them west (right on screen). */
  skew: number;
  /** Shadow length factor: long in the morning and evening, short at noon. */
  length: number;
}

/** Position of the sun over the yard at a Vietnam clock time (minutes since midnight). */
export function sunAt(minutes: number): Sun {
  const sunrise = 6 * 60;
  const sunset = 18 * 60;
  const day = minutes >= sunrise && minutes < sunset;
  const arc = Math.min(1, Math.max(0, (minutes - sunrise) / (sunset - sunrise)));
  const fromNoon = (arc - 0.5) * 2; // -1 morning … 0 noon … 1 evening
  return {
    day,
    arc,
    skew: day ? Math.round(-fromNoon * 55) : 0,
    length: day ? Math.round((0.35 + Math.abs(fromNoon) * 0.65) * 100) / 100 : 0.3,
  };
}

/** Whole days a batch has been in production, counted in Vietnam calendar days. */
export function daysInYard(startDate: string, today: string) {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${today}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.max(0, Math.round((end - start) / 86_400_000));
}

/** Dyed papers of Chàng Sơn fans; picked from the batch id so a fan keeps its colour on reload. */
export const PAPERS = [
  { name: 'giấy dó', fill: '#F3E7CC', fold: '#E6D5B0' },
  { name: 'đỏ son', fill: '#C8483C', fold: '#A8352C' },
  { name: 'vàng nghệ', fill: '#E7B54A', fold: '#CF9A2F' },
  { name: 'xanh chàm', fill: '#3F5F86', fold: '#2F4A6C' },
  { name: 'lục lá tre', fill: '#6F8F55', fold: '#587543' },
] as const;

export function paperFor(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return PAPERS[(h >>> 0) % PAPERS.length]!;
}
