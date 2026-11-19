// Route của feature PROD (phụ trách: Trí). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const prodRoutes: RouteObject[] = [
  {
    path: '/san-pham',
    element: (
      <PlaceholderPage scr="SCR-04" title="Danh sách sản phẩm" owner="Trí" task="TASK-PROD-03" />
    ),
  },
  {
    path: '/san-pham/:productId',
    element: (
      <PlaceholderPage scr="SCR-05" title="Chi tiết sản phẩm" owner="Trí" task="TASK-PROD-03" />
    ),
  },
  {
    path: '/xuong/san-pham',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage scr="SCR-22" title="Sản phẩm của tôi" owner="Trí" task="TASK-PROD-02" />
      </RequireRole>
    ),
  },
  {
    path: '/xuong/san-pham/moi',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage scr="SCR-23" title="Form sản phẩm (tạo)" owner="Trí" task="TASK-PROD-02" />
      </RequireRole>
    ),
  },
  {
    path: '/xuong/san-pham/:productId',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage scr="SCR-23" title="Form sản phẩm (sửa)" owner="Trí" task="TASK-PROD-02" />
      </RequireRole>
    ),
  },
];
