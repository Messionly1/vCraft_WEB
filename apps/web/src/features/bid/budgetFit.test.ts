import { describe, expect, it } from 'vitest';
import { budgetFit, shareOfRequest } from './budgetFit';

describe('bid letter', () => {
  it('compares the unit price with the budget per piece', () => {
    // 60.000.000 đ for 1.000 pieces = 60.000 đ/piece
    expect(budgetFit(55_000, 60_000_000, 1000)).toMatchObject({
      perPiece: 60_000,
      deltaPercent: -8,
      tone: 'under',
      label: 'Thấp hơn ngân sách 8%',
    });
    expect(budgetFit(61_000, 60_000_000, 1000)).toMatchObject({ tone: 'near' });
    expect(budgetFit(72_000, 60_000_000, 1000)).toMatchObject({ deltaPercent: 20, tone: 'over' });
    expect(budgetFit(200_000, 60_000_000, 1000)!.marker).toBe(1);
  });

  it('says nothing without a budget or a price', () => {
    expect(budgetFit(50_000, undefined, 1000)).toBeUndefined();
    expect(budgetFit(50_000, null, 1000)).toBeUndefined();
    expect(budgetFit(0, 60_000_000, 1000)).toBeUndefined();
  });

  it('measures the share of the request', () => {
    expect(shareOfRequest(250, 1000)).toBe(25);
    expect(shareOfRequest(2000, 1000)).toBe(100);
    expect(shareOfRequest(0, 1000)).toBe(0);
  });
});
