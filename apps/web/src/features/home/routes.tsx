import type { RouteObject } from 'react-router-dom';

export const homeRoutes: RouteObject[] = [
  { path: '/', lazy: () => import('./HomePage').then(({ default: Component }) => ({ Component })) },
];
