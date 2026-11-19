import { describe, expect, it } from 'vitest';
import {
  formatCalendarDate,
  formatDateTimeVN,
  formatThousands,
  formatVnd,
  normalizePhoneInput,
  parseVndInput,
} from './format';

describe('shared/lib/format', () => {
  it('tiền VND có dấu chấm hàng nghìn', () => {
    expect(formatVnd(12000)).toBe('12.000 đ');
    expect(formatThousands(5000000)).toBe('5.000.000');
    expect(formatThousands(999)).toBe('999');
  });

  it('chuyển ô nhập tiền về số nguyên', () => {
    expect(parseVndInput('12.000 đ')).toBe(12000);
    expect(parseVndInput('')).toBeNull();
  });

  it('số điện thoại chỉ nhận chữ số, tối đa 10', () => {
    expect(normalizePhoneInput('0912 345 678 9')).toBe('0912345678');
  });

  it('ngày giờ theo giờ Việt Nam', () => {
    expect(formatCalendarDate('2026-12-14')).toBe('14/12/2026');
    expect(formatDateTimeVN('2026-11-19T17:30:00.000Z')).toBe('20/11/2026 00:30');
  });
});
