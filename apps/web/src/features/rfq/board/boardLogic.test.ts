import { describe, expect, it } from 'vitest';
import type { Schemas } from '../../../shared/api/client';
import {
  boatSize,
  changeAnnouncements,
  initialAnnouncements,
  mergeAnnouncements,
  noticeAge,
  noticeMark,
  placeBoats,
  riverSpan,
  shortLeft,
  riverTicks,
  riverX,
  tilt,
} from './boardLogic';

const DAY = 86_400_000;
// 2026-12-10 05:00 UTC = 12:00 giờ VN.
const NOW = Date.parse('2026-12-10T05:00:00Z');

function item(
  overrides: Partial<Schemas['QuoteRequestSummary']> = {},
): Schemas['QuoteRequestSummary'] {
  return {
    id: 'a',
    title: 'Quạt giấy cho hội nghị',
    quantity: 500,
    bidDeadline: '2026-12-20',
    status: 'BIDDING',
    bidCount: 0,
    isAcceptingBids: true,
    postedAt: '2026-12-01T00:00:00Z',
    category: { id: 'c1', name: 'Quạt giấy' },
    ...overrides,
  } as Schemas['QuoteRequestSummary'];
}

describe('notice ageing', () => {
  it('is fresh at posting, old near the deadline, fully old once closed', () => {
    const fresh = item({ postedAt: '2026-12-10T04:00:00Z', bidDeadline: '2026-12-24' });
    const late = item({ postedAt: '2026-11-20T00:00:00Z', bidDeadline: '2026-12-10' });
    expect(noticeAge(fresh, NOW)).toBeLessThan(0.05);
    expect(noticeAge(late, NOW)).toBeGreaterThan(0.9);
    expect(noticeAge(item({ isAcceptingBids: false }), NOW)).toBe(1);
  });

  it('stamps new, closing and closed notices', () => {
    expect(noticeMark(item({ postedAt: '2026-12-10T01:00:00Z' }), NOW)).toBe('new');
    expect(noticeMark(item({ bidDeadline: '2026-12-11' }), NOW)).toBe('closing');
    expect(noticeMark(item({ isAcceptingBids: false }), NOW)).toBe('closed');
    expect(noticeMark(item(), NOW)).toBeNull();
  });

  it('tilts each notice a little, the same way every time', () => {
    expect(tilt('abc')).toBe(tilt('abc'));
    expect(Math.abs(tilt('xyz'))).toBeLessThanOrEqual(1.2);
  });
});

describe('deadline river', () => {
  it('puts the dock at the right and the span upstream', () => {
    expect(riverX(0, 16)).toBe(1);
    expect(riverX(16 * DAY, 16)).toBe(0);
    expect(riverX(100 * DAY, 16)).toBe(0);
    expect(riverX(1 * DAY, 16)).toBeGreaterThan(riverX(7 * DAY, 16));
  });

  it('fits the span to the furthest deadline and draws ticks inside it', () => {
    expect(riverSpan([14.2, 3])).toBe(17);
    expect(riverSpan([1])).toBe(10);
    expect(riverTicks(17)).toEqual([14, 7, 3, 1]);
  });

  it('writes a short time left for boat labels', () => {
    expect(shortLeft(14.2 * DAY)).toBe('Còn 14 ngày');
    expect(shortLeft(5.5 * 3_600_000)).toBe('Còn 5 giờ');
    expect(shortLeft(10 * 60_000)).toBe('Sắp hết hạn');
  });

  it('sizes boats by quantity', () => {
    expect(boatSize(250)).toBe(1);
    expect(boatSize(1000)).toBe(2);
    expect(boatSize(5000)).toBe(3);
  });

  it('keeps only open requests, closest first, in different lanes when close together', () => {
    const { boats } = placeBoats(
      [
        item({ id: 'x', bidDeadline: '2026-12-20' }),
        item({ id: 'y', bidDeadline: '2026-12-20' }),
        item({ id: 'z', bidDeadline: '2026-12-12' }),
        item({ id: 'closed', isAcceptingBids: false }),
      ],
      NOW,
    );
    expect(boats.map((b) => b.item.id)).toEqual(['z', 'x', 'y']);
    expect(boats[1]!.lane).not.toBe(boats[2]!.lane);
  });

  it('gathers boats with one deadline into a fleet without overlaps', () => {
    const same = Array.from({ length: 9 }, (_, i) =>
      item({ id: `s${i}`, bidDeadline: '2026-12-24' }),
    );
    const { boats } = placeBoats(same, NOW, 4);
    expect(boats).toHaveLength(9);
    const byLane = new Map<number, number[]>();
    for (const b of boats) byLane.set(b.lane, [...(byLane.get(b.lane) ?? []), b.x]);
    for (const xs of byLane.values()) {
      const sorted = [...xs].sort((a, b) => a - b);
      for (let i = 1; i < sorted.length; i += 1)
        expect(sorted[i]! - sorted[i - 1]!).toBeGreaterThan(0.09);
    }
    for (const b of boats) {
      expect(b.x).toBeGreaterThan(0);
      expect(b.x).toBeLessThan(1);
    }
  });
});

describe('village loudspeaker', () => {
  it('announces a new notice, one closing soon and sealed bids', () => {
    const list = [
      item({ id: 'n', postedAt: '2026-12-09T00:00:00Z' }),
      item({ id: 'c', bidDeadline: '2026-12-11' }),
      item({ id: 'b', bidCount: 4 }),
    ];
    const texts = initialAnnouncements(list, NOW).map((a) => a.text);
    expect(texts[0]).toMatch(
      /^Vừa dán cáo thị “Quạt giấy cho hội nghị”: cần 500 chiếc quạt giấy\.$/,
    );
    expect(texts[1]).toMatch(/^Còn 1 ngày .*nhận báo giá/);
    expect(texts[2]).toBe('“Quạt giấy cho hội nghị” đã có 4 báo giá kín.');
  });

  it('falls back to a summary of the board', () => {
    const texts = initialAnnouncements(
      [item({ quantity: 1200 }), item({ id: 'b', quantity: 300 })],
      NOW,
    );
    expect(texts).toHaveLength(1);
    expect(texts[0]!.text).toContain('2 cáo thị');
    expect(texts[0]!.text).toContain('1.500 chiếc');
  });

  it('reports only what changed between polls, never prices or workshops', () => {
    const before = [item({ id: 'a', bidCount: 1 })];
    const after = [item({ id: 'a', bidCount: 3 }), item({ id: 'new', title: 'Quạt mới' })];
    const changes = changeAnnouncements(before, after);
    expect(changes.map((c) => c.text)).toEqual([
      '“Quạt giấy cho hội nghị” vừa nhận thêm 2 báo giá kín (tổng 3).',
      'Cáo thị mới: “Quạt mới” cần 500 chiếc quạt giấy.',
    ]);
    expect(changes.every((c) => c.fresh)).toBe(true);
    expect(changeAnnouncements(after, after)).toEqual([]);
  });

  it('keeps the newest messages first without repeats', () => {
    const a = { id: '1', requestId: 'r', text: 'a', fresh: false };
    const b = { id: '2', requestId: 'r', text: 'b', fresh: true };
    expect(mergeAnnouncements([a], [b, a]).map((x) => x.id)).toEqual(['2', '1']);
    expect(
      mergeAnnouncements(
        [],
        Array.from({ length: 20 }, (_, i) => ({ ...a, id: String(i) })),
        5,
      ),
    ).toHaveLength(5);
  });
});
