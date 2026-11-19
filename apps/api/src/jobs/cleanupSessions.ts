// Xóa phiên đã hết hạn (bảng Session). Phụ trách: Thắng.
import { prisma } from '../shared/db/prisma';

export async function cleanupSessions(): Promise<void> {
  await prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
}
