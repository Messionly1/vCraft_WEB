import { describe, expect, it } from 'vitest';
import {
  isMissingItem,
  mergeCollectionOrder,
  moveItem,
  openingDays,
  toOpeningHours,
  toggleFeaturedProduct,
  validateOpeningDay,
} from './helpers';

describe('isMissingItem', () => {
  it('recognizes the server keys used for missing-item links', () => {
    expect(['coverImage', 'location', 'unknown', '__proto__', null].filter(isMissingItem)).toEqual([
      'coverImage',
      'location',
    ]);
  });
});

describe('opening hours', () => {
  const open = { weekday: 1, status: 'open' as const, openTime: '08:00', closeTime: '17:00' };

  it('renders seven weekdays and round-trips open, closed and unset days', () => {
    const hours = [
      { weekday: 1, isClosed: false, openTime: '08:00', closeTime: '17:00' },
      { weekday: 7, isClosed: true },
    ];
    const days = openingDays(hours);
    expect(days.map(({ weekday, status }) => [weekday, status])).toEqual([
      [1, 'open'],
      [2, 'unset'],
      [3, 'unset'],
      [4, 'unset'],
      [5, 'unset'],
      [6, 'unset'],
      [7, 'closed'],
    ]);
    expect(toOpeningHours(days)).toEqual(hours);
  });

  it('requires both times in HH:mm for an open day', () => {
    expect(validateOpeningDay({ ...open, openTime: '8:00', closeTime: '24:00' })).toEqual({
      openTime: expect.any(String),
      closeTime: expect.any(String),
    });
    expect(validateOpeningDay({ ...open, closeTime: '' })).toEqual({
      closeTime: expect.any(String),
    });
    expect(validateOpeningDay(open)).toEqual({});
  });

  it.each(['08:00', '07:59'])('rejects an open day ending at %s', (closeTime) => {
    expect(validateOpeningDay({ ...open, closeTime })).toEqual({ closeTime: expect.any(String) });
  });

  it('ignores times for closed and unset days', () => {
    expect(validateOpeningDay({ ...open, status: 'closed', openTime: '' })).toEqual({});
    expect(validateOpeningDay({ ...open, status: 'unset', closeTime: '' })).toEqual({});
  });
});

describe('moveItem', () => {
  const ids = ['a', 'b', 'c'];

  it('moves an item one position in either direction without mutating the input', () => {
    expect(moveItem(ids, 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(ids, 1, 1)).toEqual(['a', 'c', 'b']);
    expect(ids).toEqual(['a', 'b', 'c']);
  });

  it('keeps the order at both ends and handles an empty list', () => {
    expect(moveItem(ids, 0, -1)).toEqual(ids);
    expect(moveItem(ids, 2, 1)).toEqual(ids);
    expect(moveItem([], 0, 1)).toEqual([]);
  });
});

describe('toggleFeaturedProduct', () => {
  it('adds a product at the end and removes a selection without disturbing the order', () => {
    expect(toggleFeaturedProduct([], 'a')).toEqual(['a']);
    expect(toggleFeaturedProduct(['b', 'a'], 'c')).toEqual(['b', 'a', 'c']);
    expect(toggleFeaturedProduct(['b', 'a', 'c'], 'a')).toEqual(['b', 'c']);
    expect(toggleFeaturedProduct(['a'], 'a')).toEqual([]);
  });

  it('allows six selections and requires removing one before adding another', () => {
    const firstFive = ['a', 'b', 'c', 'd', 'e'];
    const full = toggleFeaturedProduct(firstFive, 'f');
    expect(full).toEqual([...firstFive, 'f']);
    expect(toggleFeaturedProduct(full, 'g')).toEqual(full);
    expect(toggleFeaturedProduct(toggleFeaturedProduct(full, 'c'), 'g')).toEqual([
      'a',
      'b',
      'd',
      'e',
      'f',
      'g',
    ]);
  });
});

describe('mergeCollectionOrder', () => {
  it('keeps saved order, drops unavailable IDs and appends new products once', () => {
    expect(mergeCollectionOrder(['c', 'hidden', 'a', 'c'], ['a', 'b', 'c', 'd', 'b'])).toEqual([
      'c',
      'a',
      'b',
      'd',
    ]);
  });

  it('uses the product list when the saved order is absent and handles no public products', () => {
    expect(mergeCollectionOrder(undefined, ['b', 'a'])).toEqual(['b', 'a']);
    expect(mergeCollectionOrder(['a'], [])).toEqual([]);
  });
});
