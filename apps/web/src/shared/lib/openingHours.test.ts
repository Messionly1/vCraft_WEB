import { afterEach, describe, expect, it, vi } from 'vitest';
import { isOpenNow, todayHours, todayHoursLabel } from './openingHours';

const monday = [{ weekday: 1, isClosed: false, openTime: '08:00', closeTime: '17:00' }];

describe('Vietnam opening hours', () => {
  afterEach(() => vi.unstubAllEnvs());
  it.each(['America/Los_Angeles', 'Asia/Tokyo'])('uses Vietnam time in %s', (zone) => {
    vi.stubEnv('TZ', zone);
    for (const [utcHour, open] of [
      [1, true],
      [3, true],
      [10, false],
      [11, false],
    ] as const) {
      const now = new Date(Date.UTC(2026, 10, 23, utcHour));
      expect(isOpenNow(monday, now)).toBe(open);
      expect(todayHoursLabel(monday, now)).toBe('08:00–17:00');
    }
  });

  it('uses the new local weekday at midnight, including closed and missing days', () => {
    const midnight = new Date('2026-11-22T17:00:00Z');
    const rest = [{ weekday: 1, isClosed: true }];
    expect(todayHoursLabel(rest, midnight)).toBe('Hôm nay nghỉ');
    expect(isOpenNow(rest, midnight)).toBe(false);
    expect(todayHoursLabel([], midnight)).toBe('Chưa cập nhật');
    expect(isOpenNow([], midnight)).toBe(false);
  });

  it('returns the hours alone, without the label wording', () => {
    const midnight = new Date('2026-11-22T17:00:00Z');
    expect(todayHours(monday, midnight)).toBe('08:00–17:00');
    expect(todayHours([{ weekday: 1, isClosed: true }], midnight)).toBe('closed');
    expect(todayHours([], midnight)).toBeNull();
  });
});
