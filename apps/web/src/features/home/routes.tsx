// Route của feature HOME (phụ trách: Thắng). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const homeRoutes: RouteObject[] = [
  {
    path: '/',
    element: <PlaceholderPage scr="SCR-01" title="Trang chủ" owner="Thắng" task="TASK-SHOW-05" />,
  },
];
