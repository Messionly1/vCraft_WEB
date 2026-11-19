// API công khai của module PROD cho module khác (design §3.3). Phụ trách: Trí.
// STUB chạy được (TASK-SYS-02). Bản thật: TASK-PROD-03, hạn 30/11. Không đổi chữ ký.
import type { Schema } from '../../contract';

export interface PublicProductRef {
  id: string;
  name: string;
  categoryId: string;
  showroomId: string;
}

/** Sản phẩm còn công khai (AS-SRS-19) để làm mẫu tham chiếu; null → rfq trả ERR-RFQ-23 */
export async function getPublicProductRef(_productId: string): Promise<PublicProductRef | null> {
  return null;
}

/** n sản phẩm công khai mới nhất cho trang chủ (FR-SHOW-11) */
export async function listLatestPublic(_n: number): Promise<Schema<'ProductCard'>[]> {
  return [];
}
