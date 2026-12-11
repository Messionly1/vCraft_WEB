import type { CurrentUser } from '../api/client';
import { WORKSPACE } from '../auth/workspace';

type Account = Pick<CurrentUser, 'role' | 'artisanProfileStatus' | 'mustChangePassword'>;

export function accountLinks(user: Account) {
  if (user.mustChangePassword) return [{ to: '/tai-khoan', label: 'Đổi mật khẩu' }];
  if (user.role === 'ARTISAN' && user.artisanProfileStatus !== 'APPROVED') {
    return [
      { to: '/xuong/ho-so', label: 'Hồ sơ hộ làm nghề' },
      { to: '/tai-khoan', label: 'Tài khoản' },
    ];
  }
  return [
    { to: WORKSPACE[user.role], label: 'Khu làm việc' },
    { to: '/tai-khoan', label: 'Tài khoản' },
  ];
}

export const ROLE_LABEL = {
  BUYER: 'Người mua sỉ',
  ARTISAN: 'Hộ làm nghề',
  ADMIN: 'Quản trị viên',
} as const;

export function accountInitial(name: string) {
  return Array.from(name.trim())[0]?.toLocaleUpperCase('vi-VN') ?? 'V';
}
