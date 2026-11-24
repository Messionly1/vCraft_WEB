import type { RouteObject } from 'react-router-dom';
import { Outlet } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';

export const newsRoutes: RouteObject[] = [
  { path: '/tin-tuc', lazy: async () => ({ Component: (await import('./PublicNews')).NewsList }) },
  {
    path: '/tin-tuc/:newsId',
    lazy: async () => ({ Component: (await import('./PublicNews')).NewsDetail }),
  },
  {
    path: '/quan-tri/tin-tuc',
    element: (
      <RequireRole roles={['ADMIN']}>
        <Outlet />
      </RequireRole>
    ),
    children: [
      { index: true, lazy: async () => ({ Component: (await import('./AdminNews')).default }) },
      { path: 'moi', lazy: async () => ({ Component: (await import('./NewsEditor')).default }) },
      {
        path: ':newsId',
        lazy: async () => ({ Component: (await import('./NewsEditor')).default }),
      },
    ],
  },
];
