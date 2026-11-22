// Route của feature PROD (phụ trách: Trí). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Trang công khai (SCR-04, SCR-05) nạp sẵn để bớt một vòng tải chunk trên mạng chậm (TASK-MEDIA-06).
import type { RouteObject } from 'react-router-dom';
import PublicProductListPage from './PublicProductListPage';
import PublicProductDetailPage from './PublicProductDetailPage';

export const prodRoutes: RouteObject[] = [
  {
    path: '/san-pham',
    Component: PublicProductListPage,
  },
  {
    path: '/san-pham/:productId',
    Component: PublicProductDetailPage,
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
