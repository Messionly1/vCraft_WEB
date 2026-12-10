import { useEffect, useRef } from 'react';
import { matchRoutes, type RouteObject } from 'react-router-dom';

// Tải trước khi người dùng có ý định mở một liên kết (rê chuột ~100 ms, focus, chạm):
// 1) mã JS của route (route `lazy`), 2) tuỳ chọn dữ liệu công khai của trang đích (warm / take).
// Bấm vào thì trang hiện gần như ngay, không thấy khung xương.

const warmedRoutes = new Set<string>();

export function prefetchRoute(to: string) {
  const path = to.split(/[?#]/)[0] ?? to;
  if (warmedRoutes.has(path)) return;
  warmedRoutes.add(path);
  // Import động để tránh vòng lặp import (router → features → shared).
  void import('../../router')
    .then(({ router }) => {
      for (const match of matchRoutes(router.routes as RouteObject[], path) ?? []) {
        const lazy = match.route.lazy;
        if (typeof lazy === 'function') void lazy().catch(() => warmedRoutes.delete(path));
      }
    })
    .catch(() => warmedRoutes.delete(path));
}

const TTL = 10_000;
const warmData = new Map<string, { at: number; promise: Promise<unknown> }>();

/** Bắt đầu tải dữ liệu `key` trước (bỏ qua nếu đã có bản còn mới). */
export function warm<T>(key: string, load: () => Promise<T>) {
  const hit = warmData.get(key);
  if (hit && Date.now() - hit.at < TTL) return;
  const promise = load();
  warmData.set(key, { at: Date.now(), promise });
  promise.catch(() => warmData.delete(key));
}

/** Dữ liệu `key`: dùng bản đã tải trước nếu còn mới, không thì tải ngay. */
export function take<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = warmData.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.promise as Promise<T>;
  return load();
}

/** Chỉ cho test. */
export function clearPrefetch() {
  warmedRoutes.clear();
  warmData.clear();
}

const INTENT_DELAY = 100;

/** Props gắn vào liên kết: rê chuột đủ lâu, focus bằng bàn phím hoặc chạm thì tải trước. */
export function usePrefetch(to: string, data?: () => void) {
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const run = () => {
    prefetchRoute(to);
    data?.();
  };
  return {
    onPointerEnter: (event: { pointerType: string }) => {
      if (event.pointerType !== 'mouse') return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(run, INTENT_DELAY);
    },
    onPointerLeave: () => window.clearTimeout(timer.current),
    onFocus: run,
    onTouchStart: run,
  };
}
