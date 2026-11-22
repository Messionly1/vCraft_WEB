import { describe, expect, it } from 'vitest';
import { isMissingItem, openingDays, toOpeningHours, validateOpeningDay } from './helpers';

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
