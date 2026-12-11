import { describe, expect, it } from 'vitest';
import { formatThousands, vietnamToday } from '../../shared/lib/format';
import { parseVndDigits, validateBidForm, vndCaretPosition } from './bidForm';

const valid = { unitPrice: '50000', quantity: '250', completionDate: '2026-12-10', note: '' };

describe('bid form validation', () => {
  it('uses the Vietnam calendar date at the UTC day boundary', () => {
    expect(vietnamToday(new Date('2026-12-09T16:59:59Z'))).toBe('2026-12-09');
    expect(vietnamToday(new Date('2026-12-09T17:00:00Z'))).toBe('2026-12-10');
    expect(vietnamToday(new Date('2026-12-09T18:00:00Z'))).toBe('2026-12-10');
    expect(validateBidForm(valid, 500, '2026-12-10')).toEqual({});
    expect(
      validateBidForm({ ...valid, completionDate: '2026-12-09' }, 500, '2026-12-10').completionDate,
    ).toBeTruthy();
    expect(
      validateBidForm({ ...valid, completionDate: '2026-02-30' }, 500, '2026-02-01').completionDate,
    ).toBeTruthy();
  });

  it('validates price and quantity and accepts VND grouping while typing', () => {
    expect(parseVndDigits('1.000.000')).toBe('1000000');
    expect(formatThousands(Number(parseVndDigits('1.000.000')))).toBe('1.000.000');
    expect(parseVndDigits('1.000.00')).toBe('100000');
    expect(parseVndDigits('1.000.0')).toBe('10000');
    expect(parseVndDigits('')).toBe('');
    expect(vndCaretPosition('19.234', 2)).toBe(2);
    expect(vndCaretPosition('19.234', 3)).toBe(4);
    expect(vndCaretPosition('19.234', 0)).toBe(0);
    expect(Number(parseVndDigits('1.000.000'))).toBe(1_000_000);
    expect(parseVndDigits('12a')).toBeNull();
    expect(parseVndDigits('10.000.000.000.000')).toBeNull();
    expect(
      validateBidForm({ ...valid, unitPrice: parseVndDigits('12.345.678.901')! }, 500, '2026-12-10')
        .unitPrice,
    ).toBeTruthy();
    expect(
      validateBidForm({ ...valid, unitPrice: '1000000001', quantity: '501' }, 500, '2026-12-10'),
    ).toMatchObject({ unitPrice: expect.any(String), quantity: expect.any(String) });
  });
});
