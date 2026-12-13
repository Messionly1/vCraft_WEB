import { describe, expect, it } from 'vitest';
import { certDate, certLink, certSpan, ribAngles } from './certificate';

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
