// Dọn ảnh mồ côi (đã tải nhưng không gắn vào đâu sau 24 giờ), design §7. Phụ trách: Trí.
import { cleanupOrphans, sweepOrphanFiles } from '../modules/media';

export async function cleanupMedia(): Promise<void> {
  try {
    await cleanupOrphans();
  } catch (error) {
    console.warn('[media] orphan cleanup failed', error);
  }
  // Tệp trên đĩa không có row MediaAsset (crash giữa prepare và commit, xóa tệp lỗi).
  await sweepOrphanFiles();
}
