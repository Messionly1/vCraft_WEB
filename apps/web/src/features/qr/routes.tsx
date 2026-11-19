// Route của feature QR (phụ trách: Trí). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Thay PlaceholderPage bằng trang thật và tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import { PlaceholderPage } from '../../shared/pages/PlaceholderPage';

export const qrRoutes: RouteObject[] = [
  {
    path: '/lo/:code',
    element: <PlaceholderPage scr="SCR-06" title="Trang QR của lô" owner="Trí" task="TASK-QR-01" />,
  },
];
