import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';
import { AuthPage } from './AuthPage';
import { ProfilePage } from './ProfilePage';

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
        <ProfilePage />
      </RequireRole>
    ),
  },
];
