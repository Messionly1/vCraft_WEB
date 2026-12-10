import { useEffect, useState, type RefObject } from 'react';

// Scroll progress through a list of elements: reaching the vertical centre of element k (1-based) at
// the anchor line gives progress k; between two centres it is fractional. Used by scroll-driven
// drawings (home "Chín công đoạn", QR trace fan).

export function progressFromCentres(centres: number[], anchor: number) {
  const n = centres.length;
  if (n === 0) return 0;
  const first = centres[0]!;
  if (anchor <= first) {
    const gap = n > 1 ? centres[1]! - first : 400;
    return Math.min(1, Math.max(0, 1 - (first - anchor) / gap));
  }
  for (let k = 0; k < n - 1; k++) {
    const a = centres[k]!;
    const b = centres[k + 1]!;
    if (anchor < b) return k + 1 + (anchor - a) / (b - a);
  }
  return n;
}

/**
 * Progress (0 … items.length) of the viewport line at `anchor` × viewport height through the items,
 * measured at most once per animation frame.
 */
export function useScrollProgress(
  items: RefObject<(HTMLElement | null)[]>,
  anchor = 0.5,
  count?: number,
) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const centres = (items.current ?? [])
        .slice(0, count)
        .filter((item): item is HTMLElement => Boolean(item))
        .map((item) => {
          const rect = item.getBoundingClientRect();
          return rect.top + rect.height / 2;
        });
      setProgress(progressFromCentres(centres, window.innerHeight * anchor));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [items, anchor, count]);
  return progress;
}
