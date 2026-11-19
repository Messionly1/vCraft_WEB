import { describe, expect, it } from 'vitest';
import {
  addDays,
  bidClosesAt,
  diffDays,
  vnDate,
  vnIsoWeekday,
  vnStartOfDay,
  vnTimeOfDay,
} from './vn';

describe('time/vn', () => {
  it('vnDate đổi sang ngày lịch Việt Nam', () => {
    expect(vnDate(new Date('2026-11-19T16:59:59.000Z'))).toBe('2026-11-19');
    expect(vnDate(new Date('2026-11-19T17:00:00.000Z'))).toBe('2026-11-20');
  });

  it('vnStartOfDay là 00:00 giờ VN', () => {
    expect(vnStartOfDay('2026-11-20').toISOString()).toBe('2026-11-19T17:00:00.000Z');
  });

  it('bidClosesAt = 00:00 VN ngày kế tiếp (AS-SRS-04)', () => {
    expect(bidClosesAt('2026-11-30').toISOString()).toBe('2026-11-30T17:00:00.000Z');
  });

  it('addDays, diffDays qua ranh giới tháng', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(diffDays('2026-11-22', '2026-12-22')).toBe(30);
  });

  it('thứ và giờ theo VN', () => {
    // 19/11/2026 là Thứ Năm; 17:30 UTC đã là 00:30 Thứ Sáu ở VN
    expect(vnIsoWeekday(new Date('2026-11-19T03:00:00Z'))).toBe(4);
    expect(vnIsoWeekday(new Date('2026-11-19T17:30:00Z'))).toBe(5);
    expect(vnTimeOfDay(new Date('2026-11-19T01:05:00Z'))).toBe('08:05');
  });

  it('từ chối ngày sai định dạng', () => {
    expect(() => vnStartOfDay('19/11/2026')).toThrow();
  });
});
