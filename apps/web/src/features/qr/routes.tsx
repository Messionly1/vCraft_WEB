// Route của feature QR (phụ trách: Trí). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Trang công khai (SCR-02 … 06) nạp sẵn để bớt một vòng tải chunk trên mạng chậm (TASK-MEDIA-06);
// trang trong khu xưởng tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import BatchTracePage from './BatchTracePage';

export const qrRoutes: RouteObject[] = [
  {
    path: '/lo/:code',
    Component: BatchTracePage,
  },
];
