// Khung trang: thanh điều hướng (logo, menu công khai, chuông thông báo, menu tài khoản) + nội dung (SRS §7).
// Trí hoàn thiện giao diện theo design system (TASK-MEDIA-01); Thắng gắn chuông (TASK-NTF-02).
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router-dom';
import { NotificationBell } from '../../features/ntf/NotificationBell';
import { useAuth } from '../auth/AuthProvider';
import { WORKSPACE } from '../auth/workspace';
import { usePrefetch } from '../lib/prefetch';
import { ButtonLink, Logo, SoundToggle } from '../ui';
import { NavigationProgress } from './NavigationProgress';

const NAV = [
  { to: '/showroom', label: 'Hộ làm nghề' },
  { to: '/san-pham', label: 'Sản phẩm' },
  { to: '/ban-do', label: 'Bản đồ' },
  { to: '/san-yeu-cau', label: 'Sàn yêu cầu' },
  { to: '/tin-tuc', label: 'Tin tức' },
];

function MenuLink({ to, label }: { to: string; label: string }) {
  const prefetch = usePrefetch(to);
  return (
    <NavLink
      to={to}
      viewTransition
      {...prefetch}
      className={({ isActive }) =>
        `relative inline-flex min-h-touch items-center rounded-control px-2 ${
          isActive ? 'font-semibold text-accent' : 'hover:text-brand'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {label}
          {isActive && <span aria-hidden="true" className="vc-nav-ink" />}
        </>
      )}
    </NavLink>
  );
}

export function AppLayout() {
  const { status, user, logout } = useAuth();
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <header className="vc-site-header z-30 border-b sm:sticky sm:top-0 border-paper-edge bg-paper/95 backdrop-blur">
        {/* 360 px: hàng 1 logo + tài khoản, hàng 2 menu cuộn ngang trong thanh (không cuộn cả trang).
            Mọi link / nút cao ≥ 44 px (NFR-14). */}
        <div className="mx-auto flex max-w-page flex-wrap items-center gap-x-3 px-4 py-1 sm:gap-x-6 sm:py-2">
          <Link
            to="/"
            viewTransition
            aria-label="vCraft – Trang chủ"
            data-vt-logo
            className="flex min-h-touch min-w-touch items-center justify-center text-brand-dark sm:justify-start"
          >
            <Logo variant="mark" size={24} className="sm:hidden" />
            <Logo variant="full" size={96} className="hidden sm:block" />
          </Link>
          <nav
            aria-label="Menu chính"
            className="order-last -mx-4 w-[calc(100%+2rem)] overflow-x-auto px-2 [mask-image:linear-gradient(to_right,black_85%,transparent)] sm:order-none sm:[mask-image:none] sm:mx-0 sm:w-auto sm:overflow-visible sm:px-0"
          >
            <ul className="flex gap-1 whitespace-nowrap text-sm">
              {NAV.map((n) => (
                <li key={n.to}>
                  <MenuLink to={n.to} label={n.label} />
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex min-w-0 items-center gap-1 text-sm sm:gap-2">
            <SoundToggle placement="inline" />
            {status === 'authenticated' && user ? (
              <>
                <NotificationBell key={user.id} />
                <Link
                  to={WORKSPACE[user.role]}
                  className="inline-flex min-h-touch min-w-0 max-w-[7.5rem] items-center px-1 hover:text-brand sm:max-w-[10rem]"
                >
                  <span className="truncate">{user.displayName}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  aria-label="Đăng xuất"
                  title="Đăng xuất"
                  className="inline-flex min-h-touch min-w-touch shrink-0 items-center justify-center px-1 text-ink-muted hover:text-accent sm:min-w-0"
                >
                  {/* Phones: an icon, so the account row fits beside the logo. */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="sm:hidden"
                  >
                    <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10" />
                  </svg>
                  <span className="hidden sm:inline">Đăng xuất</span>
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
      <footer className="border-t border-paper-edge px-4 py-6 text-center text-xs text-ink-muted">
        vCraft – Tinh hoa làng nghề, muôn phương lan tỏa · Làng quạt Chàng Sơn
      </footer>
      <SoundToggle />
      <NavigationProgress />
      <ScrollRestoration />
    </div>
  );
}
