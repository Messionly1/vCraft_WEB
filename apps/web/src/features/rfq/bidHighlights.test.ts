import { describe, expect, it } from 'vitest';
import { bidHighlights } from './bidHighlights';

const bid = (
  id: string,
  unitPrice: number,
  completionDate: string,
  status: 'SUBMITTED' | 'WITHDRAWN' = 'SUBMITTED',
) => ({
  id,
  status,
  unitPrice,
  completionDate,
});

describe('bidHighlights', () => {
  it('marks the cheapest and the earliest open bid', () => {
    const marks = bidHighlights([
      bid('a', 44000, '2027-01-21'),
      bid('b', 45000, '2027-01-10'),
      bid('c', 46000, '2027-01-30'),
    ]);
    expect(marks.get('a')).toEqual(['Giá thấp nhất']);
    expect(marks.get('b')).toEqual(['Xong sớm nhất']);
    expect(marks.has('c')).toBe(false);
  });

  it('gives one bid both marks and marks every bid in a tie', () => {
    expect(
      bidHighlights([bid('a', 40000, '2027-01-01'), bid('b', 50000, '2027-02-01')]).get('a'),
    ).toEqual(['Giá thấp nhất', 'Xong sớm nhất']);
    const tie = bidHighlights([
      bid('a', 40000, '2027-01-01'),
      bid('b', 40000, '2027-02-01'),
      bid('c', 41000, '2027-02-01'),
    ]);
    expect([tie.get('a'), tie.get('b'), tie.get('c')]).toEqual([
      ['Giá thấp nhất', 'Xong sớm nhất'],
      ['Giá thấp nhất'],
      undefined,
    ]);
  });

  it('drops a mark that every open bid shares', () => {
    const marks = bidHighlights([bid('a', 44000, '2027-01-21'), bid('b', 45000, '2027-01-21')]);
    expect(marks.get('a')).toEqual(['Giá thấp nhất']);
    expect(marks.has('b')).toBe(false);
  });

  it('ignores withdrawn bids and needs two open bids to compare', () => {
    expect(
      bidHighlights([bid('a', 1000, '2027-01-01', 'WITHDRAWN'), bid('b', 50000, '2027-02-01')])
        .size,
    ).toBe(0);
    expect(bidHighlights([]).size).toBe(0);
  });
});
