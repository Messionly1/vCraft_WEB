// Route của feature PROD (phụ trách: Trí). Đường dẫn chốt ở docs/05-ui-spec.md §1.
import type { RouteObject } from 'react-router-dom';

export const prodRoutes: RouteObject[] = [
  {
    path: '/san-pham',
    lazy: async () => ({ Component: (await import('./PublicProductListPage')).default }),
  },
  {
    path: '/san-pham/:productId',
    lazy: async () => ({ Component: (await import('./PublicProductDetailPage')).default }),
  },
  {
    path: '/treo-thu',
    lazy: async () => ({ Component: (await import('./tryon/TryOnPage')).default }),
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
