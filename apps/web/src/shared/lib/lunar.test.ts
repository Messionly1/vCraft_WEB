import { describe, expect, it } from 'vitest';
import { canChiYear, lunarLabel, lunarOf } from './lunar';

describe('lunar calendar (UTC+7)', () => {
  it('finds Tết and Trung thu on the dates villageSeason already uses', () => {
    expect(lunarOf('2026-02-17')).toEqual({ day: 1, month: 1, year: 2026, leap: false });
    expect(lunarOf('2027-02-06')).toEqual({ day: 1, month: 1, year: 2027, leap: false });
    expect(lunarOf('2026-09-25')).toMatchObject({ day: 15, month: 8, year: 2026 });
    expect(lunarOf('2028-01-26')).toMatchObject({ day: 1, month: 1, year: 2028 });
  });

  it('keeps the last days before Tết in the previous lunar year', () => {
    expect(lunarOf('2026-02-16')).toMatchObject({ month: 12, year: 2025 });
  });

  it('names the year and the day the way a wall calendar does', () => {
    expect(canChiYear(2026)).toBe('Bính Ngọ');
    expect(canChiYear(2027)).toBe('Đinh Mùi');
    expect(lunarLabel({ day: 15, month: 1, year: 2026, leap: false })).toBe('Rằm tháng Giêng');
    expect(lunarLabel({ day: 3, month: 12, year: 2026, leap: false })).toBe('Mùng 3 tháng Chạp');
    expect(lunarLabel({ day: 21, month: 11, year: 2026, leap: false })).toBe('Ngày 21 tháng Một');
  });
});
