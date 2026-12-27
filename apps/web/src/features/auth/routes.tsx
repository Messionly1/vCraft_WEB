import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';

// Tải lười: trang đăng nhập / tài khoản không nằm trong gói chung của mọi trang công khai.

export const authRoutes: RouteObject[] = [
  {
    path: '/dang-nhap',
    lazy: async () => {
      const { AuthPage } = await import('./AuthPage');
      return { element: <AuthPage key="login" mode="login" /> };
    },
  },
  {
    path: '/dang-ky',
    lazy: async () => {
      const { AuthPage } = await import('./AuthPage');
      return { element: <AuthPage key="register" mode="register" /> };
    },
  },
  {
    path: '/tai-khoan',
    lazy: async () => {
      const { ProfilePage } = await import('./ProfilePage');
      return {
        element: (
          <RequireRole allowUnapproved>
            <ProfilePage />
          </RequireRole>
        ),
      };
    },
  },
];
