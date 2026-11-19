// Route của feature ADM (phụ trách: Thắng). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const admRoutes: RouteObject[] = [
  {
    path: '/dang-ky/nghe-nhan',
    element: (
      <PlaceholderPage scr="SCR-14" title="Đăng ký Artisan" owner="Thắng" task="TASK-ADM-02" />
    ),
  },
  {
    path: '/xuong/ho-so',
    element: (
      <RequireRole roles={['ARTISAN']} allowUnapproved>
        <PlaceholderPage scr="SCR-19" title="Trạng thái hồ sơ" owner="Thắng" task="TASK-ADM-02" />
      </RequireRole>
    ),
  },
  {
    path: '/quan-tri',
    element: (
      <RequireRole roles={['ADMIN']}>
        <PlaceholderPage
          scr="SCR-36"
          title="Bảng làm việc Admin"
          owner="Thắng"
          task="TASK-ADM-03"
        />
      </RequireRole>
    ),
  },
  {
    path: '/quan-tri/ho-so',
    element: (
      <RequireRole roles={['ADMIN']}>
        <PlaceholderPage scr="SCR-37" title="Hàng chờ duyệt" owner="Thắng" task="TASK-ADM-03" />
      </RequireRole>
    ),
  },
  {
    path: '/quan-tri/ho-so/:profileId',
    element: (
      <RequireRole roles={['ADMIN']}>
        <PlaceholderPage scr="SCR-38" title="Chi tiết hồ sơ" owner="Thắng" task="TASK-ADM-03" />
      </RequireRole>
    ),
  },
  {
    path: '/quan-tri/tai-khoan',
    element: (
      <RequireRole roles={['ADMIN']}>
        <PlaceholderPage scr="SCR-39" title="Quản lý tài khoản" owner="Thắng" task="TASK-ADM-05" />
      </RequireRole>
    ),
  },
  {
    path: '/quan-tri/tai-khoan/tao-nghe-nhan',
    element: (
      <RequireRole roles={['ADMIN']}>
        <PlaceholderPage
          scr="SCR-40"
          title="Tạo tài khoản Artisan"
          owner="Thắng"
          task="TASK-ADM-06"
        />
      </RequireRole>
    ),
  },
  {
    path: '/quan-tri/nhat-ky',
    element: (
      <RequireRole roles={['ADMIN']}>
        <PlaceholderPage scr="SCR-45" title="Audit log" owner="Thắng" task="TASK-ADM-07" />
      </RequireRole>
    ),
  },
];
