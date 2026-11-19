// Route của feature NEWS (phụ trách: Thắng). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const newsRoutes: RouteObject[] = [
  {
    path: '/tin-tuc',
    element: (
      <PlaceholderPage scr="SCR-08" title="Danh sách tin tức" owner="Thắng" task="TASK-NEWS-01" />
    ),
  },
  {
    path: '/tin-tuc/:newsId',
    element: (
      <PlaceholderPage scr="SCR-09" title="Chi tiết tin" owner="Thắng" task="TASK-NEWS-01" />
    ),
  },
  {
    path: '/quan-tri/tin-tuc',
    element: (
      <RequireRole roles={['ADMIN']}>
        <PlaceholderPage scr="SCR-41" title="Quản lý tin tức" owner="Thắng" task="TASK-NEWS-01" />
      </RequireRole>
    ),
  },
  {
    path: '/quan-tri/tin-tuc/moi',
    element: (
      <RequireRole roles={['ADMIN']}>
        <PlaceholderPage
          scr="SCR-42"
          title="Form tin tức (tạo)"
          owner="Thắng"
          task="TASK-NEWS-01"
        />
      </RequireRole>
    ),
  },
  {
    path: '/quan-tri/tin-tuc/:newsId',
    element: (
      <RequireRole roles={['ADMIN']}>
        <PlaceholderPage
          scr="SCR-42"
          title="Form tin tức (sửa)"
          owner="Thắng"
          task="TASK-NEWS-01"
        />
      </RequireRole>
    ),
  },
];
