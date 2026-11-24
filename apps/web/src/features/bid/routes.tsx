// Route của feature BID (phụ trách: Huy). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const bidRoutes: RouteObject[] = [
  {
    path: '/xuong/bao-gia/:bidId/lich-su',
    lazy: async () => {
      const Page = (await import('./BidVersionHistoryPage')).default;
      return { Component: () => <RequireRole roles={['ARTISAN']}><Page /></RequireRole> };
    },
  },
  {
    path: '/mua-si/yeu-cau/:requestId/bao-gia/:bidId/lich-su',
    lazy: async () => {
      const Page = (await import('./BidVersionHistoryPage')).default;
      return { Component: () => <RequireRole roles={['BUYER']}><Page buyer /></RequireRole> };
    },
  },
  {
    path: '/xuong/bao-gia',
    lazy: async () => {
      const Page = (await import('./MyBidsPage')).default;
      return { Component: () => <RequireRole roles={['ARTISAN']}><Page /></RequireRole> };
    },
  },
  {
    path: '/san-yeu-cau/:requestId/bao-gia',
    lazy: async () => {
      const Page = (await import('./BidEditorPage')).default;
      return { Component: () => <RequireRole roles={['ARTISAN']}><Page /></RequireRole> };
    },
  },
  {
    path: '/xuong/bao-gia/:bidId/sua',
    lazy: async () => {
      const Page = (await import('./BidEditorPage')).default;
      return { Component: () => <RequireRole roles={['ARTISAN']}><Page /></RequireRole> };
    },
  },
  {
    path: '/xuong/bao-gia/:bidId',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage
          scr="SCR-29"
          title="Chi tiết báo giá và bàn bạc (Artisan)"
          owner="Huy"
          task="TASK-BID-02"
        />
      </RequireRole>
    ),
  },
  {
    path: '/mua-si/yeu-cau/:requestId/bao-gia/:bidId',
    element: (
      <RequireRole roles={['BUYER']}>
        <PlaceholderPage
          scr="SCR-35"
          title="Chi tiết báo giá và bàn bạc (Buyer)"
          owner="Huy"
          task="TASK-BID-02"
        />
      </RequireRole>
    ),
  },
];
