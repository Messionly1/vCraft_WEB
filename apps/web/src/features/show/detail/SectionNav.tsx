import { useEffect, useRef, useState } from 'react';
import { cn } from '../../../shared/ui';
import type { PageSection } from './sections';

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Height of the site header when it is sticky (sm+), so the nav and anchors sit just under it. */
function useHeaderOffset() {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const header = document.querySelector('body header');
    if (!(header instanceof HTMLElement)) return;
    const measure = () =>
      setOffset(getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  return offset;
}

/**
 * Sticky chips that jump to each block of SCR-04; the chip of the block in view is marked
 * `aria-current`. The row scrolls sideways inside itself on phones, never the page.
 */
export function SectionNav({ sections }: { sections: PageSection[] }) {
  const offset = useHeaderOffset();
  const [active, setActive] = useState(sections[0]?.id);
  const row = useRef<HTMLUListElement>(null);
  const navHeight = 56;

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const visible = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting);
        const first = sections.find(({ id }) => visible.get(id));
        if (first) setActive(first.id);
      },
      // A block counts as "in view" while it crosses the band just under the sticky bars.
      { rootMargin: `-${offset + navHeight + 8}px 0px -55% 0px` },
    );
    for (const { id } of sections) {
      const node = document.getElementById(id);
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
  }, [offset, sections]);

  // Keep the active chip visible inside the scrolling row.
  useEffect(() => {
    const chip = row.current?.querySelector<HTMLElement>('[aria-current="true"]');
    const list = row.current;
    if (!chip || !list) return;
    const left = chip.offsetLeft - list.clientWidth / 2 + chip.clientWidth / 2;
    list.scrollTo({ left, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [active]);

  function jump(id: string) {
    const section = document.getElementById(id);
    if (!section) return;
    const top = section.getBoundingClientRect().top + window.scrollY - offset - navHeight - 8;
    window.scrollTo({ top, behavior: reducedMotion() ? 'auto' : 'smooth' });
    const heading = section.querySelector<HTMLElement>('h2');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus({ preventScroll: true });
    history.replaceState(history.state, '', `#${id}`);
    setActive(id);
  }

  return (
    <nav
      aria-label="Các mục trong showroom"
      className="sticky z-20 -mx-4 border-b border-paper-edge bg-paper/95 px-4 backdrop-blur"
      style={{ top: offset }}
    >
      <ul
        ref={row}
        className="flex gap-2 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {sections.map(({ id, label }) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${id}`}
              aria-current={active === id ? 'true' : undefined}
              onClick={(event) => {
                event.preventDefault();
                jump(id);
              }}
              className={cn(
                'inline-flex min-h-touch items-center rounded-pill border px-4 text-sm font-semibold transition-colors motion-reduce:transition-none',
                active === id
                  ? 'border-brand-dark bg-brand-dark text-paper-light'
                  : 'border-paper-edge bg-paper-light text-ink hover:border-brand-dark',
              )}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
