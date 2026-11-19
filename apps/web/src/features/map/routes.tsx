// Route của feature MAP (phụ trách: Thắng). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const mapRoutes: RouteObject[] = [
  {
    path: '/ban-do',
    element: (
      <PlaceholderPage scr="SCR-07" title="Bản đồ làng nghề" owner="Thắng" task="TASK-MAP-01" />
    ),
  },
];
