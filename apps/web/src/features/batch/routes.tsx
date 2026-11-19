// Route của feature BATCH (phụ trách: Trí). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const batchRoutes: RouteObject[] = [
  {
    path: '/xuong/lo',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage scr="SCR-24" title="Lô của tôi" owner="Trí" task="TASK-BATCH-02" />
      </RequireRole>
    ),
  },
  {
    path: '/xuong/lo/:batchId',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage scr="SCR-25" title="Chi tiết lô" owner="Trí" task="TASK-BATCH-02" />
      </RequireRole>
    ),
  },
  {
    path: '/xuong/lo/:batchId/moc/moi',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage
          scr="SCR-26"
          title="Form mốc nhật ký (thêm)"
          owner="Trí"
          task="TASK-BATCH-02"
        />
      </RequireRole>
    ),
  },
  {
    path: '/xuong/lo/:batchId/moc/:milestoneId',
    element: (
      <RequireRole roles={['ARTISAN']}>
        <PlaceholderPage
          scr="SCR-26"
          title="Form mốc nhật ký (sửa)"
          owner="Trí"
          task="TASK-BATCH-02"
        />
      </RequireRole>
    ),
  },
];
