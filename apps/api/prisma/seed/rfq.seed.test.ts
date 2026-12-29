import { describe, expect, it } from 'vitest';
import { fixtureId } from './seed.data';
import { rfqSeedPlan } from './rfq.seed';

describe('TASK-RFQ-12 seed plan', () => {
  it('assigns explicit categories to all eleven confirmed mismatched fixtures', () => {
    const categories = Object.fromEntries(
      rfqSeedPlan.requests.flatMap(({ key, categoryName }) =>
        categoryName ? [[key, categoryName]] : [],
      ),
    );

    expect(categories).toEqual({
      'draft-2': 'Quạt vải / lụa',
      'sent-2': 'Quạt nan tre',
      'sent-3': 'Quạt biểu diễn (múa)',
      'sent-4': 'Quạt trang trí treo tường',
      'production-1': 'Quạt vải / lụa',
      'production-3': 'Quạt biểu diễn (múa)',
      'expired-sent': 'Quạt vải / lụa',
      'expired-bidding': 'Quạt nan tre',
      'board-3-days': 'Quạt vải / lụa',
      'board-20-days': 'Quạt nan tre',
      'board-26-days': 'Quạt vải / lụa',
    });
  });

  it('covers 26 requests across the required lifecycle states', () => {
    const counts = rfqSeedPlan.requests.reduce<Record<string, number>>((result, { status }) => {
      result[status] = (result[status] ?? 0) + 1;
      return result;
    }, {});
    expect(rfqSeedPlan.requests).toHaveLength(26);
    expect(counts).toEqual({
      DRAFT: 2,
      SENT: 8,
      BIDDING: 5,
      ACCEPTED: 2,
      IN_PRODUCTION: 3,
      DELIVERED: 2,
      CANCELLED: 2,
      EXPIRED: 2,
    });
  });

  it('keeps board deadlines within BRULE-19 relative to their posting dates', () => {
    const boardRequests = rfqSeedPlan.requests.filter(({ key }) => key.startsWith('board-'));
    expect(
      boardRequests.map(
        ({ key, status, bidCount, allotmentCount, deadlineDaysFromNow, postedDaysAgo }) => ({
          key,
          status,
          bidCount,
          allotmentCount,
          deadlineDaysFromNow,
          postedDaysAgo,
        }),
      ),
    ).toEqual([
      {
        key: 'board-1-day',
        status: 'SENT',
        bidCount: 0,
        allotmentCount: 0,
        deadlineDaysFromNow: 1,
        postedDaysAgo: 4,
      },
      {
        key: 'board-3-days',
        status: 'SENT',
        bidCount: 0,
        allotmentCount: 0,
        deadlineDaysFromNow: 3,
        postedDaysAgo: 4,
      },
      {
        key: 'board-20-days',
        status: 'SENT',
        bidCount: 0,
        allotmentCount: 0,
        deadlineDaysFromNow: 20,
        postedDaysAgo: 4,
      },
      {
        key: 'board-26-days',
        status: 'SENT',
        bidCount: 0,
        allotmentCount: 0,
        deadlineDaysFromNow: 26,
        postedDaysAgo: 4,
      },
    ]);
    for (const { deadlineDaysFromNow, postedDaysAgo } of boardRequests) {
      expect(deadlineDaysFromNow).toBeDefined();
      expect(postedDaysAgo).toBeDefined();
      expect(postedDaysAgo! + deadlineDaysFromNow!).toBeLessThanOrEqual(30);
    }
  });

  it('plans about 45 bids, 70 versions and 12 allotments', () => {
    expect(rfqSeedPlan.bidCount).toBe(42);
    expect(rfqSeedPlan.versionCount).toBe(69);
    expect(rfqSeedPlan.allotmentCount).toBe(12);
  });

  it('prepares the 5,000 fan multi-workshop scenario for K3', () => {
    expect(rfqSeedPlan.k3).toEqual({
      requestQuantity: 5_000,
      bidQuantities: [3_000, 2_000, 1_000],
      artisanIds: [
        fixtureId('artisan:workshop:quat-chang-son'),
        fixtureId('artisan:workshop:quat-tu-tam'),
        fixtureId('artisan:workshop:quat-nghe-thuat-duong-van-doan'),
      ],
    });
    expect(rfqSeedPlan.buyerId).toBe(fixtureId('buyer:1'));
    expect(rfqSeedPlan.buyerEmail).toBe('buyer1@demo.vcraft.vn');
  });

  it('maps K7 bids and allotment to the named Hòa An fixture', () => {
    expect(rfqSeedPlan.k7).toEqual({
      workshopSlug: 'xuong-quat-hoa-an',
      email: 'xuong-quat-hoa-an@demo.vcraft.vn',
      artisanId: fixtureId('artisan:workshop:xuong-quat-hoa-an'),
      showroomId: fixtureId('showroom:workshop:xuong-quat-hoa-an'),
      submittedRequestKeys: ['bidding-4', 'bidding-5'],
      allotmentRequestKey: 'production-3',
    });
  });
});
