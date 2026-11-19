// Job hết hạn yêu cầu báo giá ST-07 / ST-08 (FR-RFQ-11, ADR-04, design §6). Phụ trách: Huy.
// TODO(TASK-RFQ-09): lấy ứng viên status IN (SENT, BIDDING) AND bidClosesAt <= now(); mỗi ứng viên một
// transaction qua withRequestLock (SKIP LOCKED) và gọi chung rfq.service.expire(tx, request).
export async function expireQuoteRequests(): Promise<void> {}
