// Ảnh của các sản phẩm trong xưởng, để dán lên mặt quạt trên "Sân phơi quạt" (đợt UX 42). Danh sách lô
// chỉ trả mã và tên sản phẩm, nên đọc danh sách sản phẩm của xưởng một lần (tối đa 5 trang) và
// tra theo id. Lỗi thì sân vẫn hiện quạt giấy màu như cũ: ảnh chỉ là trang trí.
import { useCallback } from 'react';
import type { Schemas } from '../../../shared/api/client';
import { useLoad } from '../../../shared/api/useLoad';
import { listMyProducts } from '../../prod/api';

const MAX_PAGES = 5;

export type ProductPhoto = Schemas['ImageRef'];

/** Public thumbnails by product id; private images are left out (they need the protected loader). */
export function photoMap(items: Schemas['MyProductListItem'][]): Map<string, ProductPhoto> {
  const map = new Map<string, ProductPhoto>();
  for (const item of items)
    if (item.thumbnail && !item.thumbnail.isPrivate) map.set(item.id, item.thumbnail);
  return map;
}

export function useProductPhotos(): Map<string, ProductPhoto> {
  const load = useCallback(async (signal: AbortSignal) => {
    const first = await listMyProducts({ page: 1 }, signal);
    const items = [...first.items];
    const pages = Math.min(
      MAX_PAGES,
      Math.ceil(first.meta.total / Math.max(1, first.meta.pageSize)),
    );
    for (let page = 2; page <= pages; page += 1) {
      const next = await listMyProducts({ page }, signal);
      if (!next.items.length) break;
      items.push(...next.items);
    }
    return photoMap(items);
  }, []);
  const { resource } = useLoad(load);
  return resource.status === 'ready' ? resource.data : EMPTY;
}

const EMPTY = new Map<string, ProductPhoto>();
