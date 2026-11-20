// Khung trang: thanh điều hướng (logo, menu công khai, chuông thông báo, menu tài khoản) + nội dung (SRS §7).
// Trí hoàn thiện giao diện theo design system (TASK-MEDIA-01); Thắng gắn chuông (TASK-NTF-02).
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router-dom';
import { NotificationBell } from '../../features/ntf/NotificationBell';
import { useAuth } from '../auth/AuthProvider';

const NAV = [
  { to: '/showroom', label: 'Hộ làm nghề' },
  { to: '/san-pham', label: 'Sản phẩm' },
  { to: '/ban-do', label: 'Bản đồ' },
  { to: '/san-yeu-cau', label: 'Sàn yêu cầu' },
  { to: '/tin-tuc', label: 'Tin tức' },
];

const WORKSPACE = { BUYER: '/mua-si/yeu-cau', ARTISAN: '/xuong', ADMIN: '/quan-tri' } as const;

export function AppLayout() {
  const { status, user, logout } = useAuth();
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <header className="border-b border-paper-dark bg-paper/95">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/" className="font-display text-xl font-bold text-brand-dark">
            vCraft
          </Link>
          <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  isActive ? 'font-semibold text-accent' : 'hover:text-brand'
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            {status === 'authenticated' && user ? (
              <>
                <NotificationBell key={user.id} />
                <Link to={WORKSPACE[user.role]} className="hover:text-brand">
                  {user.displayName}
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="text-ink-muted hover:text-accent"
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <Link
                to="/dang-nhap"
                className="rounded-md bg-brand px-3 py-1.5 text-paper hover:bg-brand-dark"
              >
                Đăng nhập
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-paper-dark py-6 text-center text-xs text-ink-muted">
        vCraft – Tinh hoa làng nghề, muôn phương lan tỏa · Làng quạt Chàng Sơn
      </footer>
      <ScrollRestoration />
    </div>
  );
}
