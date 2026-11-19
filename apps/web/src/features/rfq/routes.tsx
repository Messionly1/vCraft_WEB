// Route của feature RFQ (phụ trách: Huy). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const rfqRoutes: RouteObject[] = [
  {
    path: '/san-yeu-cau',
    element: <PlaceholderPage scr="SCR-10" title="Sàn yêu cầu" owner="Huy" task="TASK-RFQ-06" />,
  },
  {
    path: '/san-yeu-cau/:requestId',
    element: (
      <PlaceholderPage scr="SCR-11" title="Chi tiết yêu cầu" owner="Huy" task="TASK-RFQ-06" />
    ),
  },
  {
    path: '/xuong',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage
          scr="SCR-20"
          title="Bảng làm việc Artisan"
          owner="Huy"
          task="TASK-RFQ-06"
        />
      </RequireRole>
    ),
  },
  {
    path: '/xuong/phan-viec',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage scr="SCR-30" title="Phần việc của tôi" owner="Huy" task="TASK-RFQ-08" />
      </RequireRole>
    ),
  },
  {
    path: '/xuong/phan-viec/:allotmentId',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage scr="SCR-31" title="Chi tiết phần việc" owner="Huy" task="TASK-RFQ-08" />
      </RequireRole>
    ),
  },
  {
    path: '/mua-si/yeu-cau',
    element: (
      <RequireRole roles={['BUYER']}>
        <PlaceholderPage scr="SCR-32" title="Yêu cầu của tôi" owner="Huy" task="TASK-RFQ-06" />
      </RequireRole>
    ),
  },
  {
    path: '/mua-si/yeu-cau/moi',
    element: (
      <RequireRole roles={['BUYER']}>
        <PlaceholderPage scr="SCR-33" title="Form yêu cầu (tạo)" owner="Huy" task="TASK-RFQ-06" />
      </RequireRole>
    ),
  },
  {
    path: '/mua-si/yeu-cau/:requestId/sua',
    element: (
      <RequireRole roles={['BUYER']}>
        <PlaceholderPage scr="SCR-33" title="Form yêu cầu (sửa)" owner="Huy" task="TASK-RFQ-06" />
      </RequireRole>
    ),
  },
  {
    path: '/mua-si/yeu-cau/:requestId',
    element: (
      <RequireRole roles={['BUYER']}>
        <PlaceholderPage scr="SCR-34" title="Quản lý yêu cầu" owner="Huy" task="TASK-RFQ-07" />
      </RequireRole>
    ),
  },
  {
    path: '/quan-tri/dieu-phoi',
    element: (
      <RequireRole roles={['ADMIN']}>
        <PlaceholderPage scr="SCR-43" title="Bảng điều phối đơn" owner="Huy" task="TASK-RFQ-10" />
      </RequireRole>
    ),
  },
  {
    path: '/quan-tri/dieu-phoi/:requestId',
    element: (
      <RequireRole roles={['ADMIN']}>
        <PlaceholderPage
          scr="SCR-44"
          title="Chi tiết yêu cầu (Admin)"
          owner="Huy"
          task="TASK-RFQ-10"
        />
      </RequireRole>
    ),
  },
];
