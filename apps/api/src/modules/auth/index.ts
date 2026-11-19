// API công khai của module AUTH cho module khác (design §3.3, §4.1). Phụ trách: Thắng.
import { prisma } from '../../shared/db/prisma';

/**
 * Thu hồi mọi phiên của tài khoản (khóa tài khoản, đổi mật khẩu). Gọi SAU khi transaction commit.
 * TODO(TASK-AUTH-01): xóa thêm khóa Redis `auth:session:{sid}` của từng phiên.
 */
export async function revokeSessions(userId: string, exceptSessionId?: string): Promise<void> {
  await prisma.session.deleteMany({
    where: { userId, ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}) },
  });
}

/**
 * Xóa ảnh chụp quyền `auth:user:{userId}` để quyền mới có hiệu lực ngay (duyệt, khóa, mở khóa…).
 * STUB: middleware khung chưa cache ảnh chụp nên chưa cần làm gì. TODO(TASK-AUTH-01).
 */
export async function invalidateUserSnapshot(_userId: string): Promise<void> {}
