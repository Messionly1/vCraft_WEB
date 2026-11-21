import { describe, expect, it } from 'vitest';
import { slugify, withSuffix } from './show.slug';

describe('showroom slugs', () => {
  it.each([
    ['Xưởng quạt Bà Lan', 'xuong-quat-ba-lan'],
    ['  Đặng Đức  ', 'dang-duc'],
    [' -- !@# ', 'xuong'],
  ])('converts %s to %s', (name, expected) => {
    expect(slugify(name)).toBe(expected);
  });

  it('trims trailing separators when truncating', () => {
    const slug = slugify(`${'a'.repeat(59)} bbbb`);
    expect(slug).toBe('a'.repeat(59));
    expect(withSuffix(`${'a'.repeat(57)}-bc`, 2)).toBe(`${'a'.repeat(57)}-2`);
    expect(withSuffix('a'.repeat(60), 123)).toBe(`${'a'.repeat(56)}-123`);
  });
});
