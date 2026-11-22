import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const admRoutes: RouteObject[] = [
  {
    path: '/dang-ky/nghe-nhan',
    lazy: async () => ({ Component: (await import('./RegisterPage')).default }),
  },
  {
    path: '/xuong/ho-so',
    lazy: async () => {
      const { default: Page } = await import('./OwnProfilePage');
      return {
        element: (
          <RequireRole roles={['ARTISAN']} allowUnapproved>
            <Page />
          </RequireRole>
        ),
      };
    },
  },
  {
    path: '/quan-tri',
    lazy: async () => {
      const { default: Page } = await import('./DashboardPage');
      return {
        element: (
          <RequireRole roles={['ADMIN']}>
            <Page />
          </RequireRole>
        ),
      };
    },
  },
  {
    path: '/quan-tri/ho-so',
    lazy: async () => {
      const { default: Page } = await import('./QueuePage');
      return {
        element: (
          <RequireRole roles={['ADMIN']}>
            <Page />
          </RequireRole>
        ),
      };
    },
  },
  {
    path: '/quan-tri/ho-so/:profileId',
    lazy: async () => {
      const { default: Page } = await import('./DetailPage');
      return {
        element: (
          <RequireRole roles={['ADMIN']}>
            <Page />
          </RequireRole>
        ),
      };
    },
  },
  {
    path: '/quan-tri/tai-khoan',
    element: (
      <RequireRole roles={['ADMIN']}>
        <PlaceholderPage scr="SCR-39" title="Quản lý tài khoản" owner="Thắng" task="TASK-ADM-05" />
      </RequireRole>
    ),
  },
  {
    path: '/quan-tri/tai-khoan/tao-nghe-nhan',
    element: (
      <RequireRole roles={['ADMIN']}>
        <PlaceholderPage
          scr="SCR-40"
          title="Tạo tài khoản Artisan"
          owner="Thắng"
          task="TASK-ADM-06"
        />
      </RequireRole>
    ),
  },
  {
    path: '/quan-tri/nhat-ky',
    element: (
      <RequireRole roles={['ADMIN']}>
        <PlaceholderPage scr="SCR-45" title="Audit log" owner="Thắng" task="TASK-ADM-07" />
      </RequireRole>
    ),
  },
];
