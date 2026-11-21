// Route của feature PROD (phụ trách: Trí). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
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
    lazy: async () => ({ Component: (await import('./ProductListPage')).default }),
  },
  {
    path: '/xuong/san-pham/moi',
    lazy: async () => ({ Component: (await import('./ProductEditorPage')).default }),
  },
  {
    path: '/xuong/san-pham/:productId',
    lazy: async () => ({ Component: (await import('./ProductEditorPage')).default }),
  },
];
