import { useEffect, useState } from 'react';

/**
 * Height of the site header while it is sticky (sm and up, AppLayout), so in-page sticky bars and
 * scroll targets sit just under it. 0 on phones, where the header scrolls away.
 */
export function useHeaderOffset() {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const header = document.querySelector('body header');
    if (!(header instanceof HTMLElement)) return;
    const measure = () =>
      setOffset(getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0);
    measure();
    const observer =
      typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    observer?.observe(header);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  return offset;
}
