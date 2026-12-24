import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';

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
    lazy: async () => {
      const { default: Page } = await import('./AccountsPage');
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
    path: '/quan-tri/tai-khoan/tao-nghe-nhan',
    lazy: async () => {
      const { default: Page } = await import('./CreateArtisanPage');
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
    path: '/quan-tri/nhat-ky',
    lazy: async () => {
      const { default: Page } = await import('./AuditPage');
      return {
        element: (
          <RequireRole roles={['ADMIN']}>
            <Page />
          </RequireRole>
        ),
      };
    },
  },
];
