// Dọn ảnh mồ côi (đã tải nhưng không gắn vào đâu sau 24 giờ), design §7. Phụ trách: Trí.
import { cleanupOrphans } from '../modules/media';

export async function cleanupMedia(): Promise<void> {
  await cleanupOrphans();
}
