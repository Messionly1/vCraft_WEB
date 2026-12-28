import { describe, expect, it } from 'vitest';
import { rfqNotificationSummaries } from './rfq.notifications';

describe('RFQ notification summaries', () => {
  it('builds the NTF-08 Buyer cancellation message', () => {
    expect(rfqNotificationSummaries.requestCancelledByBuyer('Quạt giấy Chàng Sơn')).toBe(
      'Yêu cầu Quạt giấy Chàng Sơn đã bị người mua hủy',
    );
  });

  it('uses the workshop name as is in NTF-11 and NTF-12', () => {
    const title = 'Đặt 5.000 quạt giấy';
    expect(rfqNotificationSummaries.allotmentStarted('Xưởng Quạt Từ Tâm', title, false)).toBe(
      'Xưởng Quạt Từ Tâm đã bắt đầu sản xuất phần việc của Đặt 5.000 quạt giấy',
    );
    expect(rfqNotificationSummaries.allotmentStarted('Xưởng Quạt Từ Tâm', title, true)).toBe(
      'Xưởng Quạt Từ Tâm đã bắt đầu sản xuất phần việc của Đặt 5.000 quạt giấy; yêu cầu đã chuyển sang Đang sản xuất',
    );
    expect(rfqNotificationSummaries.allotmentHandedOver('Xưởng Quạt Từ Tâm', 2000, title)).toBe(
      'Xưởng Quạt Từ Tâm báo đã bàn giao 2.000 chiếc của Đặt 5.000 quạt giấy. Vui lòng xác nhận khi nhận hàng',
    );
  });

  it('groups thousands in NTF-01 and NTF-06', () => {
    expect(rfqNotificationSummaries.newMatchingRequest('Quạt giấy', 5000)).toContain('5.000 chiếc');
    expect(rfqNotificationSummaries.bidAccepted('Quạt giấy', 3000)).toContain('3.000 chiếc');
  });
});
