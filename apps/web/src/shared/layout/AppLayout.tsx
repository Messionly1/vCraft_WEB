// Khung trang: thanh điều hướng (logo, menu công khai, chuông thông báo, menu tài khoản) + nội dung (SRS §7).
// Trí hoàn thiện giao diện theo design system (TASK-MEDIA-01); Thắng gắn chuông (TASK-NTF-02).
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router-dom';
import { NotificationBell } from '../../features/ntf/NotificationBell';
import { useAuth } from '../auth/AuthProvider';
import { WORKSPACE } from '../auth/workspace';
import { ButtonLink, Logo } from '../ui';

const NAV = [
  { to: '/showroom', label: 'Hộ làm nghề' },
  { to: '/san-pham', label: 'Sản phẩm' },
  { to: '/ban-do', label: 'Bản đồ' },
  { to: '/san-yeu-cau', label: 'Sàn yêu cầu' },
  { to: '/tin-tuc', label: 'Tin tức' },
];

export function AppLayout() {
  const { status, user, logout } = useAuth();
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <header className="z-30 border-b sm:sticky sm:top-0 border-paper-edge bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-page flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/" className="text-brand-dark">
            <Logo variant="mark" size={24} className="sm:hidden" />
            <Logo variant="full" size={96} className="hidden sm:block" />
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
              <ButtonLink to="/dang-nhap">Đăng nhập</ButtonLink>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-paper-edge py-6 text-center text-xs text-ink-muted">
        vCraft – Tinh hoa làng nghề, muôn phương lan tỏa · Làng quạt Chàng Sơn
      </footer>
      <ScrollRestoration />
    </div>
  );
}
