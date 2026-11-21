// Route của feature SHOW (phụ trách: Trí). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const showRoutes: RouteObject[] = [
  {
    path: '/showroom',
    lazy: () => import('./ShowroomDirectoryPage').then((page) => ({ Component: page.default })),
  },
  {
    path: '/showroom/:slug',
    lazy: () => import('./ShowroomDetailPage').then((page) => ({ Component: page.default })),
  },
  {
    path: '/xuong/showroom',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage scr="SCR-21" title="Quản lý showroom" owner="Trí" task="TASK-SHOW-02" />
      </RequireRole>
    ),
  },
];
