// Gộp route của mọi feature (design §3.2, §17.2). Phụ trách: Thắng.
// Thêm màn hình: sửa features/<mod>/routes.tsx của mình, KHÔNG sửa file này.
import { createBrowserRouter } from 'react-router-dom';
import { admRoutes } from './features/adm/routes';
import { authRoutes } from './features/auth/routes';
import { batchRoutes } from './features/batch/routes';
import { bidRoutes } from './features/bid/routes';
import { homeRoutes } from './features/home/routes';
import { mapRoutes } from './features/map/routes';
import { newsRoutes } from './features/news/routes';
import { ntfRoutes } from './features/ntf/routes';
import { prodRoutes } from './features/prod/routes';
import { qrRoutes } from './features/qr/routes';
import { rfqRoutes } from './features/rfq/routes';
import { showRoutes } from './features/show/routes';
import { AppLayout } from './shared/layout/AppLayout';
import { devRoutes } from './shared/pages/devRoutes';
import { NotFoundPage, RouteErrorPage } from './shared/pages/ErrorPages';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        // Errors of a page (its chunk failed to load, it crashed) show inside the layout, so the
        // header and navigation stay.
        errorElement: <RouteErrorPage />,
        children: [
          ...homeRoutes,
          ...authRoutes,
          ...admRoutes,
          ...newsRoutes,
          ...mapRoutes,
          ...ntfRoutes,
          ...showRoutes,
          ...prodRoutes,
          ...batchRoutes,
          ...qrRoutes,
          ...rfqRoutes,
          ...bidRoutes,
          ...devRoutes, // chỉ có khi chạy dev (/__ui)
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
