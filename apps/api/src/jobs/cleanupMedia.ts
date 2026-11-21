// Dọn ảnh mồ côi (đã tải nhưng không gắn vào đâu sau 24 giờ), design §7. Phụ trách: Trí.
import { cleanupOrphans, sweepOrphanFiles } from '../modules/media';

export async function cleanupMedia(): Promise<void> {
  let cleanupFailure: { error: unknown } | undefined;
  try {
    await cleanupOrphans();
  } catch (error) {
    console.error('[job:cleanup-media] orphan cleanup failed', error);
    cleanupFailure = { error };
  }
  // Tệp trên đĩa không có row MediaAsset (crash giữa prepare và commit, xóa tệp lỗi).
  try {
    await sweepOrphanFiles();
  } catch (error) {
    if (!cleanupFailure) throw error;
  }
  if (cleanupFailure) throw cleanupFailure.error;
}
