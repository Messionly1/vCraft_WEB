import { describe, expect, it } from 'vitest';
import { rfqSeedPlan } from './rfq.seed';

describe('TASK-RFQ-12 seed plan', () => {
  it('covers 22 requests across the required lifecycle states', () => {
    const counts = rfqSeedPlan.requests.reduce<Record<string, number>>((result, { status }) => {
      result[status] = (result[status] ?? 0) + 1;
      return result;
    }, {});
    expect(rfqSeedPlan.requests).toHaveLength(22);
    expect(counts).toEqual({
      DRAFT: 2,
      SENT: 4,
      BIDDING: 5,
      ACCEPTED: 2,
      IN_PRODUCTION: 3,
      DELIVERED: 2,
      CANCELLED: 2,
      EXPIRED: 2,
    });
  });

  it('plans about 45 bids, 70 versions and 12 allotments', () => {
    expect(rfqSeedPlan.bidCount).toBe(43);
    expect(rfqSeedPlan.versionCount).toBe(70);
    expect(rfqSeedPlan.allotmentCount).toBe(12);
  });

  it('prepares the 5,000 fan multi-workshop scenario for K3', () => {
    expect(rfqSeedPlan.k3).toEqual({
      requestQuantity: 5_000,
      bidQuantities: [3_000, 2_000, 1_000],
    });
  });
});
