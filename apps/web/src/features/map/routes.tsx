import type { RouteObject } from 'react-router-dom';

export const mapRoutes: RouteObject[] = [
  {
    path: '/ban-do',
    lazy: () => import('./VillageMapPage').then(({ default: Component }) => ({ Component })),
  },
];
