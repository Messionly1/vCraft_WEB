import { describe, expect, it } from 'vitest';
import { normalizeProductName } from './prod.normalize';

describe('normalizeProductName', () => {
  it.each([
    ['  QUẠT\tGIẤY\nChàng Sơn  ', 'quat giay chang son'],
    ['ĐỎ, đen và TRẮNG', 'do, den va trang'],
    ['Qua\u0323t', 'quat'],
    ['Quạt 한글', 'quat 한글'],
    ['Fan 2026', 'fan 2026'],
  ])('normalizes %j to %j', (name, expected) => {
    expect(normalizeProductName(name)).toBe(expected);
  });
});
