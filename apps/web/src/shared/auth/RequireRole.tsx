// Chặn màn hình theo vai trò (FR-AUTH-05, FR-AUTH-06). Guest → /dang-nhap?returnTo=<trang hiện tại>.
// Đây chỉ là trải nghiệm; quyền thật luôn được máy chủ kiểm tra lại (NFR-07).
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Schemas } from '../api/client';
import { ForbiddenPage } from '../pages/ErrorPages';
import { useAuth } from './AuthProvider';

export type Role = Schemas['Role'];

interface Props {
  /** Rỗng = mọi người đã đăng nhập */
  roles?: Role[];
  /** Artisan Chờ duyệt / Từ chối được vào (SCR-19). Mặc định chỉ Artisan Đã duyệt */
  allowUnapproved?: boolean;
  children: ReactNode;
}

export function RequireRole({ roles = [], allowUnapproved = false, children }: Props) {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <p className="p-6 text-ink-muted">Đang tải…</p>;
  if (status === 'guest' || !user) {
    const returnTo = encodeURIComponent(location.pathname + location.search + location.hash);
    return <Navigate to={`/dang-nhap?returnTo=${returnTo}`} replace />;
  }
  if (roles.length > 0 && !roles.includes(user.role)) return <ForbiddenPage />;
  if (user.role === 'ARTISAN' && user.artisanProfileStatus !== 'APPROVED' && !allowUnapproved) {
    return <Navigate to="/xuong/ho-so" replace />;
  }
  return <>{children}</>;
}
