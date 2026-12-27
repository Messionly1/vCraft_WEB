// Khung trang: thanh điều hướng (logo, menu công khai, chuông thông báo, menu tài khoản) + nội dung (SRS §7).
// Trí hoàn thiện giao diện theo design system (TASK-MEDIA-01); Thắng gắn chuông (TASK-NTF-02).
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { NotificationBell } from '../../features/ntf/NotificationBell';
import { WorkshopDock } from '../../features/batch/WorkshopDock';
import { useAuth } from '../auth/AuthProvider';
import { markFanSweep } from '../lib/fanSweep';
import { usePrefetch } from '../lib/prefetch';
import { useRouteMeta } from '../lib/pageTitle';
import { ButtonLink, Logo, SoundToggle } from '../ui';
import { AccountMenu } from './AccountMenu';
import { RoleGuide } from './RoleGuide';
import { workspaceTheme } from './workspaceTheme';
import { WorkspaceAreaContext } from '../ui/workspaceArea';
import '../ui/workspaceArea.css';
import { guideKey } from './guideContent';
import { QuickNavigation } from './QuickNavigation';
import { homeFor } from '../auth/workspace';
import { NavigationProgress } from './NavigationProgress';
import { VillageNightScene } from '../ui/themes/Ornaments';
import { ThemeStrip } from '../ui/themes/ThemedHero';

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
      onClick={markFanSweep}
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideReplayToken, setGuideReplayToken] = useState(0);
  const location = useLocation();
  useRouteMeta();
  const stripTheme = workspaceTheme(location.pathname, user?.role);
  useEffect(() => setMobileOpen(false), [location.key]);
  const key = guideKey(user);
  useEffect(() => {
    if (status === 'loading') return;
    if (!user) return;
    const landing = user ? homeFor(user) : '/';
    if (location.pathname !== landing) return;
    try {
      setGuideOpen(localStorage.getItem(`vc-guide:${key}`) !== 'done');
    } catch {
      setGuideOpen(true);
    }
  }, [key, location.pathname, status, user]);
  function closeGuide() {
    setGuideOpen(false);
    try {
      localStorage.setItem(`vc-guide:${key}`, 'done');
    } catch {
      /* Private browsing can deny storage. */
    }
  }
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <header className="vc-site-header z-30 border-b sm:sticky sm:top-0 border-paper-edge bg-paper/95 backdrop-blur">
        {/* 360 px: hàng 1 logo + tài khoản, hàng 2 menu cuộn ngang trong thanh (không cuộn cả trang).
            Mọi link / nút cao ≥ 44 px (NFR-14). */}
        <div className="mx-auto flex max-w-page flex-wrap items-center gap-x-2 px-3 py-1 sm:gap-x-6 sm:px-4 sm:py-2">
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
            id="vc-mobile-nav"
            className={`${mobileOpen ? 'block' : 'hidden'} order-last w-full border-t border-paper-edge py-2 sm:order-none sm:mx-0 sm:block sm:w-auto sm:border-0 sm:p-0`}
          >
            <ul className="grid gap-1 text-sm sm:flex sm:whitespace-nowrap">
              {NAV.map((n) => (
                <li key={n.to}>
                  <MenuLink to={n.to} label={n.label} />
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex min-w-0 items-center gap-1 text-sm sm:gap-2">
            <QuickNavigation user={user} />
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-controls="vc-mobile-nav"
              onClick={() => setMobileOpen((value) => !value)}
              className="inline-flex min-h-touch items-center gap-1 rounded-control px-2 font-semibold text-brand-dark hover:bg-brand-50 sm:hidden"
            >
              <span aria-hidden="true">{mobileOpen ? '×' : '☰'}</span> Menu
            </button>
            <SoundToggle placement="inline" />
            {status === 'authenticated' && user ? (
              <>
                <NotificationBell key={user.id} />
                <AccountMenu user={user} logout={logout} />
              </>
            ) : (
              <ButtonLink to="/dang-nhap">Đăng nhập</ButtonLink>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1" data-area={stripTheme}>
        <WorkspaceAreaContext.Provider value={stripTheme}>
          {/* Khu làm việc: dải bàn xưởng / quầy buôn / xà đình (05-ui-spec §2.5), khác vẻ lễ hội của khu khách xem. */}
          {stripTheme && <ThemeStrip key={stripTheme} theme={stripTheme} />}
          <RoleGuide
            user={user}
            open={guideOpen}
            onClose={closeGuide}
            replayToken={guideReplayToken}
          />
          <Outlet />
        </WorkspaceAreaContext.Provider>
      </main>
      <VillageNightScene>
        <p className="mx-auto w-fit max-w-full rounded-card bg-black/45 px-4 py-1 text-center text-xs text-paper-light/85 backdrop-blur-sm sm:text-sm">
          vCraft – Tinh hoa làng nghề, muôn phương lan tỏa · Làng quạt Chàng Sơn
          <button
            type="button"
            onClick={() => {
              setGuideReplayToken((value) => value + 1);
              setGuideOpen(true);
            }}
            className="ml-3 inline-flex min-h-touch items-center font-semibold text-[#f6cf5a] underline underline-offset-4 hover:text-paper-light"
          >
            Xem lại hướng dẫn
          </button>
        </p>
      </VillageNightScene>
      <WorkshopDock />
      <SoundToggle />
      <NavigationProgress />
      <ScrollRestoration />
    </div>
  );
}
