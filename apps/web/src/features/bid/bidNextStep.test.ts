import { describe, expect, it } from 'vitest';
import type { Schemas } from '../../shared/api/client';
import { bidNextStep } from './bidNextStep';

function bid(
  status: Schemas['BidStatus'],
  request: Schemas['QuoteRequestStatus'],
  extra: Partial<Schemas['MyBidItem']> = {},
): Schemas['MyBidItem'] {
  return {
    id: 'b1',
    quoteRequest: { id: 'r1', title: 'Quạt giấy', status: request },
    status,
    currentVersion: 1,
    unitPrice: 45000,
    quantity: 500,
    completionDate: '2027-01-21',
    updatedAt: '2026-12-23T10:00:00.000Z',
    ...extra,
  };
}

describe('bidNextStep', () => {
  it('lets a submitted bid on an open request be revised while the buyer compares', () => {
    const step = bidNextStep(bid('SUBMITTED', 'BIDDING'));
    expect(step.tone).toBe('wait');
    expect(step.cta?.to).toBe('/xuong/bao-gia/b1/sua');
  });

  it('offers to send a withdrawn bid again only while the request takes bids', () => {
    expect(bidNextStep(bid('WITHDRAWN', 'SENT')).cta?.label).toBe('Sửa và gửi lại');
    const closed = bidNextStep(bid('WITHDRAWN', 'ACCEPTED'));
    expect(closed.cta).toBeUndefined();
    expect(closed.tone).toBe('done');
  });

  it('sends an accepted bid to its allotment', () => {
    const step = bidNextStep(bid('ACCEPTED', 'IN_PRODUCTION', { allotmentId: 'a 1' }));
    expect(step).toMatchObject({ tone: 'act', cta: { to: '/xuong/phan-viec/a%201' } });
    expect(bidNextStep(bid('ACCEPTED', 'DELIVERED', { allotmentId: 'a1' })).tone).toBe('done');
    expect(bidNextStep(bid('ACCEPTED', 'ACCEPTED')).cta).toBeUndefined();
  });

  it('closes rejected and void bids without an action', () => {
    expect(bidNextStep(bid('REJECTED', 'ACCEPTED')).cta).toBeUndefined();
    expect(bidNextStep(bid('VOID', 'EXPIRED')).text).toMatch(/hết hạn/);
    expect(bidNextStep(bid('VOID', 'CANCELLED')).text).toMatch(/bị hủy/);
  });
});
