import { describe, expect, it } from 'vitest';
import {
  certDate,
  certLink,
  certSpan,
  ribAngles,
  selectCertificateMilestones,
} from './certificate';

describe('certDate', () => {
  it('formats calendar dates and timestamps as dd/mm/yyyy', () => {
    expect(certDate('2026-11-21')).toBe('21/11/2026');
    expect(certDate('2026-11-29T17:30:00.000Z')).toBe('29/11/2026');
  });
});

describe('certSpan', () => {
  it('spans the earliest to the latest milestone whatever the order', () => {
    expect(
      certSpan([
        { stageName: 'b', performedDate: '2026-11-29' },
        { stageName: 'a', performedDate: '2026-11-21' },
      ]),
    ).toBe('21/11/2026 – 29/11/2026');
  });

  it('shows one date for a single-day log and nothing for an empty one', () => {
    expect(certSpan([{ stageName: 'a', performedDate: '2026-11-21' }])).toBe('21/11/2026');
    expect(certSpan([])).toBe('');
  });
});

describe('ribAngles', () => {
  it('gives one symmetric rib per milestone', () => {
    const ribs = ribAngles(9);
    expect(ribs).toHaveLength(9);
    expect(ribs[0]).toBe(-75);
    expect(ribs[8]).toBe(75);
    expect(ribs[4]).toBe(0);
  });

  it('keeps a single rib upright and never fans past 170 degrees', () => {
    expect(ribAngles(1)).toEqual([0]);
    expect(ribAngles(0)).toEqual([]);
    const many = ribAngles(40);
    expect(many[0]).toBe(-85);
    expect(many[39]).toBe(85);
  });
});

describe('certLink', () => {
  it('drops the protocol and encodes the code', () => {
    expect(certLink('https://vcraft.example', 'CS-6K4YX-FBHYU')).toBe(
      'vcraft.example/lo/CS-6K4YX-FBHYU',
    );
  });
});

describe('selectCertificateMilestones', () => {
  const milestones = (count: number) =>
    Array.from({ length: count }, (_, i) => ({
      stageName: `stage ${i + 1}`,
      performedDate: `2026-${String(Math.floor(i / 28) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
    }));

  it('keeps an empty list empty', () => {
    expect(selectCertificateMilestones([])).toEqual({ milestones: [], omitted: 0 });
  });

  it('keeps all 12 milestones in date order', () => {
    const input = milestones(12).reverse();
    const result = selectCertificateMilestones(input);
    expect(result.milestones.map((x) => x.milestone)).toEqual(milestones(12));
    expect(result.milestones.map((x) => x.no)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
    expect(result.omitted).toBe(0);
  });

  it('keeps the first and latest milestones for 13 entries', () => {
    const input = milestones(13);
    const result = selectCertificateMilestones(input);
    expect(result.milestones.map((x) => x.milestone)).toEqual([
      ...input.slice(0, 6),
      ...input.slice(-6),
    ]);
    expect(result.milestones.map((x) => x.no)).toEqual([1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13]);
    expect(result.omitted).toBe(1);
  });

  it('keeps the first and latest milestones for 40 entries', () => {
    const input = milestones(40);
    const result = selectCertificateMilestones(input);
    expect(result.milestones.map((x) => x.milestone)).toEqual([
      ...input.slice(0, 6),
      ...input.slice(-6),
    ]);
    expect(result.milestones.map((x) => x.no).slice(6)).toEqual([35, 36, 37, 38, 39, 40]);
    expect(result.omitted).toBe(28);
  });
});
