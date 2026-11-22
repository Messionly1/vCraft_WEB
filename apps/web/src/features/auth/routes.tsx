import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';
import { AuthPage } from './AuthPage';

export const authRoutes: RouteObject[] = [
  {
    path: '/dang-nhap',
    element: <AuthPage key="login" mode="login" />,
  },
  {
    path: '/dang-ky',
    element: <AuthPage key="register" mode="register" />,
  },
  {
    path: '/tai-khoan',
    element: (
      <RequireRole allowUnapproved>
        <PlaceholderPage scr="SCR-16" title="Hồ sơ cá nhân" owner="Thắng" task="TASK-AUTH-04" />
      </RequireRole>
    ),
  },
];
