import { describe, expect, it } from 'vitest';
import { rfqNotificationSummaries } from './rfq.notifications';

describe('RFQ notification summaries', () => {
  it('builds the NTF-08 Buyer cancellation message', () => {
    expect(rfqNotificationSummaries.requestCancelledByBuyer('Quạt giấy Chàng Sơn')).toBe(
      'Yêu cầu Quạt giấy Chàng Sơn đã bị người mua hủy',
    );
  });
});
