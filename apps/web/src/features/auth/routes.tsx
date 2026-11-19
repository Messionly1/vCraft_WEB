// Route của feature AUTH (phụ trách: Thắng). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const authRoutes: RouteObject[] = [
  {
    path: '/dang-nhap',
    element: <PlaceholderPage scr="SCR-12" title="Đăng nhập" owner="Thắng" task="TASK-AUTH-03" />,
  },
  {
    path: '/dang-ky',
    element: (
      <PlaceholderPage scr="SCR-13" title="Đăng ký Buyer" owner="Thắng" task="TASK-AUTH-03" />
    ),
  },
  {
    path: '/tai-khoan',
    element: (
      <RequireRole>
        <PlaceholderPage scr="SCR-16" title="Hồ sơ cá nhân" owner="Thắng" task="TASK-AUTH-04" />
      </RequireRole>
    ),
  },
];
