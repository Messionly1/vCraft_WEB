// API công khai của module BID cho module khác (design §3.3). Phụ trách: Huy.
// STUB chạy được (TASK-SYS-02). Bản thật: TASK-BID-04, hạn 01/12. Không đổi chữ ký.
import type { Tx } from '../../shared/db/prisma';

export { bidErrors } from './bid.errors';
export { toCompareRow } from './bid.mapper';
export {
  getBid,
  getBidForAdmin,
  getAdminMessageContext,
  listBidIdsForRequest,
  listMessagesForAdmin,
} from './bid.service';

/**
 * FR-BID-12: rút mọi báo giá Submitted của hộ vừa bị khóa (biến thể ST-14), chạy TRONG transaction của lockUser.
 * Trả số báo giá đã rút.
 */
export async function withdrawAllForLockedArtisan(_tx: Tx, _artisanId: string): Promise<number> {
  return 0;
}
