import { describe, expect, it } from 'vitest';
import { formatVnd } from '../../shared/lib/format';
import {
  buildProductParams,
  isProductSearchTooShort,
  parseProductFilters,
} from './publicProductFilters';

describe('public product query', () => {
  it('round-trips filters and trims the search keyword', () => {
    const filters = {
      categoryId: '58145233-c6f8-4e1d-b44e-a1a96d29ba23',
      showroomId: '1655b8bf-53e4-463a-9a46-4f679d94f296',
      q: '  lụa sen & tre  ',
      sort: 'price_desc',
      page: 3,
    } as const;
    const params = buildProductParams(filters);

    expect(params.has('page')).toBe(true);
    expect(parseProductFilters(new URLSearchParams(params.toString()))).toEqual({
      ...filters,
      q: 'lụa sen & tre',
    });
    expect(buildProductParams({ ...filters, page: 1 }).has('page')).toBe(false);
  });

  it('treats an empty search keyword as no search', () => {
    const filters = parseProductFilters(new URLSearchParams());
    expect(buildProductParams({ ...filters, q: '  ' }).has('q')).toBe(false);
  });

  it('uses default sort and page for missing or invalid values', () => {
    const defaults = { categoryId: '', showroomId: '', q: undefined, sort: 'newest', page: 1 };
    expect(parseProductFilters(new URLSearchParams())).toEqual(defaults);
    expect(parseProductFilters(new URLSearchParams('sort=oldest&page=2.5'))).toEqual(defaults);
    expect(buildProductParams(parseProductFilters(new URLSearchParams())).toString()).toBe('');
    expect(parseProductFilters(new URLSearchParams('sort=price_asc&page=2'))).toMatchObject({
      sort: 'price_asc',
      page: 2,
    });
  });

  it('validates short submitted keywords and allows an unfiltered URL', () => {
    const blank = parseProductFilters(new URLSearchParams('q=++'));
    expect(buildProductParams(blank).toString()).toBe('');
    expect(isProductSearchTooShort(blank.q)).toBe(false);
    expect(isProductSearchTooShort('á ')).toBe(true);
    expect(isProductSearchTooShort('🎨')).toBe(true);
    expect(isProductSearchTooShort(' áa ')).toBe(false);
    expect(isProductSearchTooShort(undefined)).toBe(false);
  });
});

describe('product price formatting', () => {
  it('formats the price in đồng with Vietnamese thousands separators', () => {
    expect(formatVnd(0)).toBe('0 đ');
    expect(formatVnd(12000)).toBe('12.000 đ');
    expect(formatVnd(1250000)).toBe('1.250.000 đ');
  });
});
