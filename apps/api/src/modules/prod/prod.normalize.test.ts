import { describe, expect, it } from 'vitest';
import { normalizeProductName, normalizeProductSearchWords } from './prod.normalize';
import { listProductsQuery } from './prod.schemas';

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

describe('public product search query', () => {
  it('normalizes accents, whitespace and repeated words into a stable word list', () => {
    expect(normalizeProductSearchWords(' SEn\tLỤA\n sen ')).toEqual(['lua', 'sen']);
    expect(normalizeProductSearchWords('')).toEqual([]);
    expect(listProductsQuery.parse({ q: 'lụa sen' })).toEqual(
      listProductsQuery.parse({ q: 'sen lua' }),
    );
  });

  it('canonicalizes filters, falls back on invalid inputs and validates q after trimming', () => {
    const id = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
    expect(
      listProductsQuery.parse({
        categoryId: id.toUpperCase(),
        showroomId: 'bad',
        sort: 'bad',
        page: '-2',
      }),
    ).toEqual({ categoryId: id, showroomId: undefined, words: [], sort: 'newest', page: 1 });
    expect(listProductsQuery.parse({ q: ' lx ', sort: 'price_asc', page: '2' })).toMatchObject({
      words: ['lx'],
      sort: 'price_asc',
      page: 2,
    });
    for (const q of [' ', ' a ', 'x'.repeat(101)]) {
      expect(listProductsQuery.safeParse({ q }).success).toBe(false);
    }
    expect(listProductsQuery.safeParse({ q: `  ${'x'.repeat(100)}  ` }).success).toBe(true);
  });
});
