// Route của feature NTF (phụ trách: Thắng). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { RequireRole } from '../../shared/auth/RequireRole';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const ntfRoutes: RouteObject[] = [
  {
    path: '/thong-bao',
    element: (
      <RequireRole>
        <PlaceholderPage scr="SCR-17" title="Thông báo" owner="Thắng" task="TASK-NTF-02" />
      </RequireRole>
    ),
  },
];
