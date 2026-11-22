// API công khai của module PROD cho module khác (design §3.3). Phụ trách: Trí.
import type { Schema } from '../../contract';
import { findPublicProductRef } from './prod.repository';
import { productParams } from './prod.schemas';
import * as service from './prod.service';

export {
  listCollectionProductIds,
  listFeaturedProductIds,
  setShowroomProductOrder,
} from './prod.repository';
export { listShowroomCollection } from './prod.service';

export interface PublicProductRef {
  id: string;
  name: string;
  categoryId: string;
  showroomId: string;
}

/** Sản phẩm còn công khai (AS-SRS-19) để làm mẫu tham chiếu; null → rfq trả ERR-RFQ-23 */
export async function getPublicProductRef(productId: string): Promise<PublicProductRef | null> {
  const result = productParams.safeParse({ productId });
  if (!result.success) return null;
  return findPublicProductRef(result.data.productId);
}

/** n sản phẩm công khai mới nhất cho trang chủ (FR-SHOW-11) */
export async function listLatestPublic(n: number): Promise<Schema<'ProductCard'>[]> {
  if (!Number.isInteger(n) || n <= 0) return [];
  return service.listLatestPublic(Math.min(n, 24));
}
