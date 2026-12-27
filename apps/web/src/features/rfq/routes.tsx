// Route của feature RFQ (phụ trách: Huy). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';

export const rfqRoutes: RouteObject[] = [
  {
    path: '/san-yeu-cau',
    lazy: () => import('./QuoteRequestBoardPage').then((module) => ({ Component: module.default })),
  },
  {
    path: '/san-yeu-cau/:requestId',
    lazy: () =>
      import('./QuoteRequestDetailPage').then((module) => ({ Component: module.default })),
  },
  {
    path: '/xuong',
    lazy: async () => {
      const Page = (await import('./ArtisanDashboardPage')).default;
      return {
        Component: () => (
          <RequireRole roles={['ARTISAN']}>
            <Page />
          </RequireRole>
        ),
      };
    },
  },
  {
    path: '/xuong/phan-viec',
    lazy: async () => {
      const Page = (await import('./MyAllotmentsPage')).default;
      return {
        Component: () => (
          <RequireRole roles={['ARTISAN']}>
            <Page />
          </RequireRole>
        ),
      };
    },
  },
  {
    path: '/xuong/phan-viec/:allotmentId',
    lazy: async () => {
      const Page = (await import('./AllotmentDetailPage')).default;
      return {
        Component: () => (
          <RequireRole roles={['ARTISAN']}>
            <Page />
          </RequireRole>
        ),
      };
    },
  },
  {
    path: '/mua-si/yeu-cau',
    lazy: async () => {
      const Page = (await import('./MyQuoteRequestsPage')).default;
      return {
        Component: () => (
          <RequireRole roles={['BUYER']}>
            <Page />
          </RequireRole>
        ),
      };
    },
  },
  {
    path: '/mua-si/yeu-cau/moi',
    lazy: async () => {
      const Page = (await import('./QuoteRequestEditorPage')).default;
      return {
        Component: () => (
          <RequireRole roles={['BUYER']}>
            <Page />
          </RequireRole>
        ),
      };
    },
  },
  {
    path: '/mua-si/yeu-cau/:requestId/sua',
    lazy: async () => {
      const Page = (await import('./QuoteRequestEditorPage')).default;
      return {
        Component: () => (
          <RequireRole roles={['BUYER']}>
            <Page />
          </RequireRole>
        ),
      };
    },
  },
  {
    path: '/mua-si/yeu-cau/:requestId',
    lazy: async () => {
      const Page = (await import('./QuoteRequestManagementPage')).default;
      return {
        Component: () => (
          <RequireRole roles={['BUYER']}>
            <Page />
          </RequireRole>
        ),
      };
    },
  },
  {
    path: '/quan-tri/dieu-phoi',
    lazy: async () => {
      const Page = (await import('./AdminDispatchPage')).default;
      return {
        Component: () => (
          <RequireRole roles={['ADMIN']}>
            <Page />
          </RequireRole>
        ),
      };
    },
  },
  {
    path: '/quan-tri/dieu-phoi/:requestId',
    lazy: async () => {
      const Page = (await import('./AdminRequestDetailPage')).default;
      return {
        Component: () => (
          <RequireRole roles={['ADMIN']}>
            <Page />
          </RequireRole>
        ),
      };
    },
  },
];
