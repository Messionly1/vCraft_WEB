// Route của feature BID (phụ trách: Huy). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const bidRoutes: RouteObject[] = [
  {
    path: '/xuong/bao-gia',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage scr="SCR-27" title="Báo giá của tôi" owner="Huy" task="TASK-BID-02" />
      </RequireRole>
    ),
  },
  {
    path: '/san-yeu-cau/:requestId/bao-gia',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage scr="SCR-28" title="Form báo giá (gửi)" owner="Huy" task="TASK-BID-02" />
      </RequireRole>
    ),
  },
  {
    path: '/xuong/bao-gia/:bidId/sua',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage
          scr="SCR-28"
          title="Form báo giá (sửa, gửi lại)"
          owner="Huy"
          task="TASK-BID-02"
        />
      </RequireRole>
    ),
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
