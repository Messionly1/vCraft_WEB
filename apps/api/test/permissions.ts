// Lớp người dùng của ma trận phân quyền SRS §6.1 cho bộ test TASK-SYS-07 (design §12.3).
// G Guest · B Buyer · Ap Artisan chờ duyệt / bị từ chối · A Artisan đã duyệt · AD Admin,
// thêm tài khoản bị khóa còn phiên cũ (SRS §4.0: ERR-AUTH-08).
import { prisma } from '../src/shared/db/prisma';
import { loginAs } from './auth';

export const PERMISSION_CLASSES = [
  'GUEST',
  'BUYER',
  'ARTISAN_UNAPPROVED',
  'REJECTED',
  'ARTISAN',
  'ADMIN',
  'LOCKED',
] as const;
export type PermissionClass = (typeof PERMISSION_CLASSES)[number];

/** Phiên đăng nhập cho một lớp; Guest không có phiên (undefined). */
export async function sessionFor(cls: PermissionClass) {
  if (cls === 'GUEST') return undefined;
  if (cls === 'REJECTED') {
    const session = await loginAs('ARTISAN_UNAPPROVED');
    await prisma.artisanProfile.update({
      where: { userId: session.user.id },
      data: { status: 'REJECTED', activeNationalId: null },
    });
    return session;
  }
  if (cls === 'LOCKED') {
    const session = await loginAs('ARTISAN');
    await prisma.user.update({
      where: { id: session.user.id },
      data: { status: 'LOCKED', lockReason: 'Permission test' },
    });
    return session;
  }
  return loginAs(cls);
}

/** Mã HTTP và mã lỗi khi lớp này bị từ chối ở bước xác thực / vai trò (SRS §4.0). */
export function denialFor(cls: PermissionClass): { status: number; code: string } {
  if (cls === 'GUEST') return { status: 401, code: 'ERR-AUTH-01' };
  if (cls === 'LOCKED') return { status: 403, code: 'ERR-AUTH-08' };
  return { status: 403, code: 'ERR-AUTH-03' };
}
