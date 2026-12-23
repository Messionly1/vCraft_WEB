import type { RouteObject } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { admRoutes } from '../../features/adm/routes';
import { authRoutes } from '../../features/auth/routes';
import { batchRoutes } from '../../features/batch/routes';
import { bidRoutes } from '../../features/bid/routes';
import { homeRoutes } from '../../features/home/routes';
import { mapRoutes } from '../../features/map/routes';
import { newsRoutes } from '../../features/news/routes';
import { ntfRoutes } from '../../features/ntf/routes';
import { prodRoutes } from '../../features/prod/routes';
import { qrRoutes } from '../../features/qr/routes';
import { rfqRoutes } from '../../features/rfq/routes';
import { showRoutes } from '../../features/show/routes';
import { SITE_TITLE, excerpt, formatTitle, routeMeta } from './pageTitle';

function paths(routes: RouteObject[], base = ''): string[] {
  return routes.flatMap((route) => {
    const own = route.path
      ? route.path.startsWith('/')
        ? route.path
        : `${base.replace(/\/$/, '')}/${route.path}`
      : base;
    return [...(route.path || route.index ? [own] : []), ...paths(route.children ?? [], own)];
  });
}

const all = paths([
  ...homeRoutes,
  ...authRoutes,
  ...admRoutes,
  ...newsRoutes,
  ...mapRoutes,
  ...ntfRoutes,
  ...showRoutes,
  ...prodRoutes,
  ...batchRoutes,
  ...qrRoutes,
  ...rfqRoutes,
  ...bidRoutes,
]);

describe('page titles', () => {
  it.each(all.filter((path) => path !== '/'))('names the tab at %s', (path) => {
    const sample = path.replace(/:[A-Za-z]+/g, 'x1');
    expect(routeMeta(sample)?.title).toBeTruthy();
  });

  it('picks the specific route before a parameter route with the same prefix', () => {
    expect(routeMeta('/xuong/san-pham/moi')?.title).toBe('Thêm sản phẩm');
    expect(routeMeta('/xuong/lo/abc/moc/moi')?.title).toBe('Thêm mốc sản xuất');
    expect(routeMeta('/san-yeu-cau/abc/bao-gia')?.title).toBe('Gửi báo giá');
  });

  it('gives the public pages a description and leaves unknown paths untitled', () => {
    for (const path of [
      '/',
      '/showroom',
      '/san-pham',
      '/lo/CS-ABCDE',
      '/ban-do',
      '/tin-tuc',
      '/san-yeu-cau',
    ])
      expect(routeMeta(path)?.description).toBeTruthy();
    expect(routeMeta('/khong-co')).toBeUndefined();
  });

  it('formats the title with the site name', () => {
    expect(formatTitle('Sản phẩm')).toBe('Sản phẩm · vCraft Chàng Sơn');
    expect(formatTitle('  ')).toBe(SITE_TITLE);
    expect(formatTitle()).toBe(SITE_TITLE);
  });

  it('cuts long text on a word boundary', () => {
    expect(excerpt('  Quạt   giấy\nđẹp ')).toBe('Quạt giấy đẹp');
    expect(excerpt('')).toBeUndefined();
    const long = excerpt('quạt '.repeat(60))!;
    expect(long.length).toBeLessThanOrEqual(156);
    expect(long.endsWith('quạt…')).toBe(true);
  });
});
