// Route của feature SHOW (phụ trách: Trí). Đường dẫn chốt ở docs/05-ui-spec.md §1.
// Trang công khai (SCR-02 … 06) nạp sẵn để bớt một vòng tải chunk trên mạng chậm (TASK-MEDIA-06);
// trang trong khu xưởng tải lười, vd.
//   { path: '/x', lazy: () => import('./pages/XPage').then((m) => ({ Component: m.default })) }
import type { RouteObject } from 'react-router-dom';
import ShowroomDirectoryPage from './ShowroomDirectoryPage';
import ShowroomDetailPage from './ShowroomDetailPage';

export const showRoutes: RouteObject[] = [
  {
    path: '/showroom',
    Component: ShowroomDirectoryPage,
  },
  {
    path: '/showroom/:slug',
    Component: ShowroomDetailPage,
  },
  {
    path: '/xuong/showroom',
    lazy: () => import('./ShowroomEditorPage').then((m) => ({ Component: m.default })),
  },
];
