// API công khai của module RFQ cho module khác (design §3.3). Phụ trách: Huy.
// STUB chạy được (TASK-SYS-02). Bản thật: TASK-RFQ-04, hạn 30/11. Không đổi chữ ký.
import type { QuoteRequestStatus } from '@prisma/client';
import type { Schema } from '../../contract';
import * as service from './rfq.service';

export { rfqErrors } from './rfq.errors';
export { applyExpiryIfDue, expiryCandidateWhere, SEVEN_DAYS } from './rfq.expiry';
export { acceptBids, expireIfDue } from './rfq.service';

/** n yêu cầu đang nhận báo giá, dạng rút gọn BRULE-57 (an toàn cho Guest), cho trang chủ */
export async function listOpenSummaries(_n: number): Promise<Schema<'QuoteRequestSummary'>[]> {
  return service.listOpenSummaries(_n);
}

/** Đếm yêu cầu theo trạng thái cho bảng làm việc Admin */
export async function countByStatus(): Promise<Record<QuoteRequestStatus, number>> {
  return service.countByStatus();
}
