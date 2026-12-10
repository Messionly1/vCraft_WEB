import type { Schemas } from '../api/client';

type Hours = readonly Schemas['OpeningHour'][];

function vietnamTime(now: Date) {
  return new Date(now.getTime() + 7 * 60 * 60 * 1000);
}

function todaysHours(hours: Hours, time: Date) {
  return hours.find(({ weekday }) => weekday === (time.getUTCDay() || 7));
}

export function isOpenNow(hours: Hours, now = new Date()): boolean {
  const time = vietnamTime(now);
  const today = todaysHours(hours, time);
  if (!today?.openTime || !today.closeTime || today.isClosed) return false;
  const clock = time.toISOString().slice(11, 16);
  return today.openTime <= clock && clock < today.closeTime;
}

/** Today's hours on their own: `'closed'`, a range such as `08:00–17:00`, or `null` if not set. */
export function todayHours(hours: Hours, now = new Date()): string | 'closed' | null {
  const today = todaysHours(hours, vietnamTime(now));
  if (today?.isClosed) return 'closed';
  if (!today?.openTime || !today.closeTime) return null;
  return today.openTime + '–' + today.closeTime;
}

export function todayHoursLabel(hours: Hours, now = new Date()): string {
  const today = todayHours(hours, now);
  if (today === 'closed') return 'Hôm nay nghỉ';
  return today ?? 'Chưa cập nhật';
}
