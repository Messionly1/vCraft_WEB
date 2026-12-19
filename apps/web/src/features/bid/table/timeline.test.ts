import { describe, expect, it } from 'vitest';
import {
  buildTimeline,
  dayLabel,
  readOnlyText,
  shouldAutoScroll,
  tiltFor,
  versionChanges,
  vnDay,
} from './timeline';

const v = (
  versionNo: number,
  createdAt: string,
  unitPrice = 45_000,
  completionDate = '2026-12-20',
) => ({
  versionNo,
  unitPrice,
  quantity: 500,
  totalAmount: unitPrice * 500,
  completionDate,
  createdAt,
});

describe('vnDay and dayLabel', () => {
  it('reads the day in Vietnam time', () => {
    // 18:30 UTC on 12/12 is already 13/12 in Vietnam.
    expect(vnDay('2026-12-12T18:30:00Z')).toBe('2026-12-13');
  });

  it('names today and yesterday, dates otherwise', () => {
    const now = new Date('2026-12-13T05:00:00Z');
    expect(dayLabel('2026-12-13', now)).toBe('Hôm nay');
    expect(dayLabel('2026-12-12', now)).toBe('Hôm qua');
    expect(dayLabel('2026-12-01', now)).toBe('01/12/2026');
  });
});

describe('versionChanges', () => {
  it('lists price, total and date changes and nothing else', () => {
    expect(versionChanges(v(1, ''), v(2, '', 42_000, '2026-12-22'))).toEqual([
      { field: 'unitPrice', from: 45_000, to: 42_000 },
      { field: 'totalAmount', from: 22_500_000, to: 21_000_000 },
      { field: 'completionDate', from: '2026-12-20', to: '2026-12-22' },
    ]);
    expect(versionChanges(v(1, ''), v(2, ''))).toEqual([]);
  });
});

describe('buildTimeline', () => {
  const now = new Date('2026-12-13T05:00:00Z');
  it('interleaves versions (sent newest first) and messages by time, with day marks', () => {
    const items = buildTimeline(
      [
        { id: 'm1', createdAt: '2026-12-12T03:00:00Z' },
        { id: 'm2', createdAt: '2026-12-13T02:00:00Z' },
      ],
      [v(2, '2026-12-13T01:00:00Z', 42_000), v(1, '2026-12-12T02:00:00Z')],
      now,
    );
    expect(items.map((item) => item.key)).toEqual([
      'd2026-12-12',
      'v1',
      'm1',
      'd2026-12-13',
      'v2',
      'm2',
    ]);
    const second = items[4];
    expect(second?.kind === 'version' && second.changes[0]).toEqual({
      field: 'unitPrice',
      from: 45_000,
      to: 42_000,
    });
    expect(items[1]?.kind === 'version' && items[1].first).toBe(true);
  });

  it('puts a version before a message sent at the same instant', () => {
    const items = buildTimeline(
      [{ id: 'm1', createdAt: '2026-12-13T01:00:00Z' }],
      [v(1, '2026-12-13T01:00:00Z')],
      now,
    );
    expect(items.map((item) => item.key)).toEqual(['d2026-12-13', 'v1', 'm1']);
  });
});

describe('tiltFor', () => {
  it('is steady per id and stays within ±0.8°', () => {
    expect(tiltFor('abc')).toBe(tiltFor('abc'));
    for (const id of ['a', 'bb', 'ccc', 'm-1', 'm-2', '9f8e']) {
      expect(Math.abs(tiltFor(id))).toBeLessThanOrEqual(0.8);
    }
  });
});

describe('shouldAutoScroll', () => {
  it('scrolls when the reader was at the bottom before the message arrived', () => {
    expect(shouldAutoScroll({ wasAtBottom: true, newestIsMine: false })).toBe(true);
  });

  it('scrolls to a message sent by the current user', () => {
    expect(shouldAutoScroll({ wasAtBottom: false, newestIsMine: true })).toBe(true);
  });

  it('keeps the reader position for another sender when they were not at the bottom', () => {
    expect(shouldAutoScroll({ wasAtBottom: false, newestIsMine: false })).toBe(false);
  });
});

describe('readOnlyText', () => {
  it('turns the API reason into words', () => {
    expect(readOnlyText('BID_WITHDRAWN')).toBe('xưởng đã rút báo giá');
    expect(readOnlyText(undefined)).toBe('');
    expect(readOnlyText('SOMETHING_NEW')).toBe('');
  });
});
