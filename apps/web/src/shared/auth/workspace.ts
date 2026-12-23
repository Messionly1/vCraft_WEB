import type { CurrentUser } from '../api/client';
import { safeReturnTo } from './returnTo';

export const WORKSPACE = {
  BUYER: '/mua-si/yeu-cau',
  ARTISAN: '/xuong',
  ADMIN: '/quan-tri',
} as const;

export function homeFor(
  user: Pick<CurrentUser, 'role' | 'artisanProfileStatus' | 'mustChangePassword'>,
  returnTo?: string | null,
): string {
  if (user.mustChangePassword) return '/tai-khoan';
  const destination = safeReturnTo(returnTo);
  if (destination) return destination;
  if (user.role === 'ARTISAN' && user.artisanProfileStatus !== 'APPROVED') return '/xuong/ho-so';
  return WORKSPACE[user.role];
}
