import type { QuoteRequest } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { bidClosesAt } from '../../shared/time/vn';
import { assertPublishRules } from './rfq.service';

const now = new Date('2026-11-20T05:00:00.000Z');

function dbDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function publishable(overrides: Partial<QuoteRequest> = {}): QuoteRequest {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    buyerId: '00000000-0000-4000-8000-000000000002',
    title: 'Đặt làm 500 chiếc quạt giấy sự kiện',
    categoryId: '00000000-0000-4000-8000-000000000003',
    referenceProductId: null,
    referenceProductName: null,
    quantity: 500,
    description: 'Yêu cầu quạt giấy in logo hai màu, đóng gói theo từng bộ riêng.',
    budget: null,
    bidDeadline: dbDate('2026-11-25'),
    bidClosesAt: bidClosesAt('2026-11-25'),
    deliveryDeadline: dbDate('2026-11-30'),
    status: 'DRAFT',
    postedAt: null,
    acceptedAt: null,
    cancelledBy: null,
    cancelReason: null,
    cancelledAt: null,
    expiredAt: null,
    bidCount: 0,
    allotmentCount: 0,
    version: 1,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('BRULE-19', () => {
  it('accepts a complete request in the 1–30 calendar-day window', () => {
    expect(() => assertPublishRules(publishable(), now)).not.toThrow();
  });

  it.each([
    ['title', { title: 'Quá ngắn' }, 'ERR-RFQ-01'],
    ['category', { categoryId: null }, 'ERR-RFQ-01'],
    ['quantity', { quantity: null }, 'ERR-RFQ-01'],
    ['description', { description: 'Ngắn' }, 'ERR-RFQ-01'],
    ['deadline today', { bidDeadline: dbDate('2026-11-20') }, 'ERR-RFQ-02'],
    [
      'deadline after 30 days',
      {
        bidDeadline: dbDate('2026-12-21'),
        deliveryDeadline: dbDate('2026-12-22'),
      },
      'ERR-RFQ-02',
    ],
    [
      'delivery is not after bid deadline',
      { deliveryDeadline: dbDate('2026-11-25') },
      'ERR-RFQ-03',
    ],
  ])('rejects %s', (_name, overrides, code) => {
    expect(() => assertPublishRules(publishable(overrides), now)).toThrowError(
      expect.objectContaining({ code }),
    );
  });

  it('uses original postedAt and requires an edited Sent deadline to remain in the future', () => {
    const sent = publishable({
      status: 'SENT',
      postedAt: new Date('2026-11-10T05:00:00.000Z'),
      bidDeadline: dbDate('2026-11-20'),
    });
    expect(() => assertPublishRules(sent, now)).toThrowError(
      expect.objectContaining({ code: 'ERR-RFQ-02' }),
    );
  });
});
