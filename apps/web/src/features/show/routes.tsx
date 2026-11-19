// Route của feature SHOW (phụ trách: Trí). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const showRoutes: RouteObject[] = [
  {
    path: '/showroom',
    element: <PlaceholderPage scr="SCR-02" title="Danh bạ hộ" owner="Trí" task="TASK-SHOW-03" />,
  },
  {
    path: '/showroom/:slug',
    element: <PlaceholderPage scr="SCR-03" title="Showroom" owner="Trí" task="TASK-SHOW-03" />,
  },
  {
    path: '/xuong/showroom',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage scr="SCR-21" title="Quản lý showroom" owner="Trí" task="TASK-SHOW-02" />
      </RequireRole>
    ),
  },
  // Trang xem thử design system (TASK-MEDIA-01), chỉ có khi chạy dev; bản build production bỏ hẳn
  ...(import.meta.env.DEV
    ? [
        {
          path: '/__ui',
          lazy: () =>
            import('../../shared/pages/UiShowcasePage').then((m) => ({ Component: m.default })),
        },
      ]
    : []),
];
