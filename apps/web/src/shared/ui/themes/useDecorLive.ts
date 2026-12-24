// Lớp trang trí (phông hero, cảnh làng đêm ở chân trang) chỉ chuyển động khi người xem thấy nó.
// Phần lớn các chuyển động này chạy trên phần tử SVG nên trình duyệt phải tính lại style mỗi khung
// hình; để chúng đứng yên lúc trang đang tải, khi đã cuộn khỏi màn hình và khi tab bị ẩn. Khi đã
// thấy, cảnh chuyển động một lúc rồi đứng yên như bức tranh; cuộn đi rồi quay lại thì chạy tiếp.
import { useEffect, useRef } from 'react';

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

/** How long the decor moves each time it comes into view. */
export const DECOR_LIVE_MS = 15_000;

/** Pure rule, exported for tests: decor moves only when the page is ready, it is on screen, the tab is shown and its time on screen has not run out. */
export function decorState(
  ready: boolean,
  inView: boolean,
  tabVisible: boolean,
  settled = false,
): 'live' | 'still' {
  return ready && inView && tabVisible && !settled ? 'live' : 'still';
}

/**
 * Sets `data-decor="live" | "still"` on the element; CSS pauses the decor animations while still.
 * `liveMs` is how long it moves each time it comes into view; `Infinity` keeps it moving while seen
 * (the home hero), so it only stops off screen or in a hidden tab.
 */
export function useDecorLive<T extends HTMLElement | SVGElement>(liveMs: number = DECOR_LIVE_MS) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const win = window as IdleWindow;
    let ready = false;
    let inView = typeof IntersectionObserver !== 'function';
    let settled = false;
    let settleId: number | undefined;
    const apply = () => {
      const state = decorState(ready, inView, document.visibilityState !== 'hidden', settled);
      el.dataset.decor = state;
      if (state === 'live' && settleId === undefined && Number.isFinite(liveMs)) {
        settleId = window.setTimeout(() => {
          settled = true;
          apply();
        }, liveMs);
      }
    };
    apply();

    const io =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver((entries) => {
            const next = entries.some((entry) => entry.isIntersecting);
            if (next && !inView) {
              // Back on screen: move again for a while.
              settled = false;
              window.clearTimeout(settleId);
              settleId = undefined;
            }
            inView = next;
            apply();
          })
        : null;
    io?.observe(el);

    // Start after the page has loaded and the main thread is free, like the home hero.
    let idleId: number | undefined;
    let timerId: number | undefined;
    const start = () => {
      ready = true;
      apply();
    };
    const kick = () => {
      if (win.requestIdleCallback) idleId = win.requestIdleCallback(start, { timeout: 1500 });
      else timerId = window.setTimeout(start, 300);
    };
    if (document.readyState === 'complete') kick();
    else window.addEventListener('load', kick, { once: true });
    document.addEventListener('visibilitychange', apply);

    return () => {
      io?.disconnect();
      window.removeEventListener('load', kick);
      document.removeEventListener('visibilitychange', apply);
      if (idleId !== undefined) win.cancelIdleCallback?.(idleId);
      if (timerId !== undefined) window.clearTimeout(timerId);
      window.clearTimeout(settleId);
    };
  }, [liveMs]);
  return ref;
}
