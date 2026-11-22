import { Outlet, type RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';

export const ntfRoutes: RouteObject[] = [
  {
    path: '/thong-bao',
    element: (
      <RequireRole allowUnapproved>
        <Outlet />
      </RequireRole>
    ),
    children: [
      {
        index: true,
        lazy: () => import('./NotificationsPage').then((m) => ({ Component: m.default })),
      },
    ],
  },
];
