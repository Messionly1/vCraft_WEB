import type { RouteObject } from 'react-router-dom';

const milestonePage = async () => ({ Component: (await import('./MilestoneEditorPage')).default });

export const batchRoutes: RouteObject[] = [
  {
    path: '/xuong/lo',
    lazy: async () => ({ Component: (await import('./BatchListPage')).default }),
  },
  {
    path: '/xuong/lo/:batchId',
    lazy: async () => ({ Component: (await import('./BatchDetailPage')).default }),
  },
  { path: '/xuong/lo/:batchId/moc/moi', lazy: milestonePage },
  { path: '/xuong/lo/:batchId/moc/:milestoneId', lazy: milestonePage },
];
