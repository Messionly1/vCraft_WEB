// Route chỉ có khi chạy dev (không thuộc module nghiệp vụ nào). Bản build production: mảng rỗng, trang bị bỏ hẳn.
import type { RouteObject } from 'react-router-dom';

export const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        // Trang xem thử design system (TASK-MEDIA-01, docs/05-ui-spec.md §2, §3)
        path: '/__ui',
        lazy: () => import('./UiShowcasePage').then((m) => ({ Component: m.default })),
      },
      {
        // Trang xem thử năm chủ đề nghệ thuật của các khu (05-ui-spec §2.4)
        path: '/__chu-de',
        lazy: () => import('./ThemePreviewPage').then((m) => ({ Component: m.default })),
      },
    ]
  : [];
