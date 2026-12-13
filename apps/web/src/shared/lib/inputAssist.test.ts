import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addDays,
  clearFormDraft,
  dateHint,
  daysBetween,
  quickDates,
  readFormDraft,
  vndInWords,
  writeFormDraft,
} from './inputAssist';

describe('inputAssist', () => {
  it('reads amounts in words', () => {
    expect(vndInWords(45_000)).toBe('45 nghìn đồng');
    expect(vndInWords(12_500_000)).toBe('12,5 triệu đồng');
    expect(vndInWords(1_234_567)).toBe('khoảng 1,2 triệu đồng');
    expect(vndInWords(2_000_000_000)).toBe('2 tỷ đồng');
    expect(vndInWords(900)).toBe('900 đồng');
    expect(vndInWords(999_950)).toBe('khoảng 1 triệu đồng');
    expect(vndInWords(999_960_000)).toBe('khoảng 1 tỷ đồng');
    expect(vndInWords(999_999)).toBe('khoảng 1 triệu đồng');
    expect(vndInWords(0)).toBe('');
  });

  it('adds and counts calendar days across months', () => {
    expect(addDays('2026-12-25', 10)).toBe('2027-01-04');
    expect(daysBetween('2026-12-12', '2027-01-11')).toBe(30);
  });

  it('describes a date relative to today', () => {
    expect(dateHint('2026-12-12', '2026-12-26')).toBe('Còn 14 ngày (thứ Bảy, 26/12)');
    expect(dateHint('2026-12-12', '2026-12-13')).toBe('Ngày mai (Chủ nhật, 13/12)');
    expect(dateHint('2026-12-12', '')).toBe('');
  });

  it('keeps quick picks inside the allowed range', () => {
    expect(
      quickDates(
        '2026-12-12',
        [
          ['1 tuần', 7],
          ['1 tháng', 30],
          ['2 tháng', 60],
        ],
        undefined,
        '2027-01-11',
      ),
    ).toEqual([
      { label: '1 tuần', value: '2026-12-19' },
      { label: '1 tháng', value: '2027-01-11' },
    ]);
  });

  describe('form drafts', () => {
    beforeEach(() => {
      const data = new Map<string, string>();
      vi.stubGlobal('localStorage', {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => void data.set(key, value),
        removeItem: (key: string) => void data.delete(key),
      });
    });
    afterEach(() => {
      clearFormDraft('t');
      vi.unstubAllGlobals();
    });
    it('round-trips and ignores broken data', () => {
      writeFormDraft('t', { title: 'Quạt' }, 5);
      expect(readFormDraft('t')).toEqual({ savedAt: 5, values: { title: 'Quạt' } });
      localStorage.setItem('vc-form-draft:t', '{oops');
      expect(readFormDraft('t')).toBeNull();
    });
  });
});
