// "Dạo làng": danh bạ trải thành một cuộn tranh giấy dó kéo ngang. Mỗi hộ là một mái nhà có ảnh xưởng thật;
// rê chuột / focus vào nhà thì khói bếp bay lên. Đường làng vẽ bằng một nét mực son chạy dọc cuộn.
import { useRef } from 'react';
import { Link, useViewTransitionState } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { usePrefetch, warm } from '../../../shared/lib/prefetch';
import { mediaName, mediaStyle, type MediaHandoff } from '../../../shared/lib/viewTransition';
import { cn, ImageFrame } from '../../../shared/ui';
import { getShowroom, showroomKey } from '../api';
import { OpenFlame } from './OpenFlame';
import './directory.css';

type Card = Schemas['ShowroomCard'];

function House({
  showroom,
  index,
  open,
  active,
  onHover,
}: {
  showroom: Card;
  index: number;
  open: boolean;
  active: boolean;
  onHover: (id: string | undefined) => void;
}) {
  const to = `/showroom/${encodeURIComponent(showroom.slug)}`;
  const opening = useViewTransitionState(to);
  const prefetch = usePrefetch(to, () => warm(showroomKey(showroom.slug), () => getShowroom(showroom.slug)));
  return (
    <li
      className={cn('vc-house', index % 2 ? 'is-low' : 'is-high', active && 'is-active')}
      onPointerEnter={() => onHover(showroom.id)}
      onPointerLeave={() => onHover(undefined)}
    >
      <Link
        to={to}
        {...prefetch}
        viewTransition
        state={{ media: showroom.coverImage } satisfies MediaHandoff}
        onFocus={(event) => {
          onHover(showroom.id);
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          event.currentTarget.scrollIntoView({
            block: 'nearest',
            inline: 'center',
            behavior: reduced ? 'auto' : 'smooth',
          });
        }}
        onBlur={() => onHover(undefined)}
        className="group grid justify-items-center gap-2 rounded-card p-2 outline-offset-4"
      >
        <span aria-hidden="true" className="vc-house-smoke">
          <i />
          <i />
          <i />
        </span>
        <span aria-hidden="true" className="vc-house-roof" />
        <span className="vc-house-wall block w-full" style={mediaStyle(opening && mediaName('showroom', showroom.slug))}>
          <ImageFrame image={showroom.coverImage} alt={showroom.name} variant="thumb" ratio="4/3" />
        </span>
        <span className="line-clamp-2 text-center font-display text-base font-semibold leading-snug text-ink group-hover:text-accent-dark">
          {showroom.name}
        </span>
        {open && <OpenFlame />}
      </Link>
    </li>
  );
}

export function ScrollPainting({
  showrooms,
  openIds,
  activeId,
  onHover,
}: {
  showrooms: Card[];
  openIds: Set<string>;
  activeId?: string;
  onHover: (id: string | undefined) => void;
}) {
  const strip = useRef<HTMLUListElement>(null);
  function scrollBy(direction: 1 | -1) {
    const element = strip.current;
    if (!element) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.scrollBy({ left: direction * element.clientWidth * 0.8, behavior: reduced ? 'auto' : 'smooth' });
  }
  return (
    <section aria-label="Dạo làng: các hộ trên cuộn tranh" className="vc-scroll relative">
      <span aria-hidden="true" className="vc-scroll-rod is-left" />
      <span aria-hidden="true" className="vc-scroll-rod is-right" />
      <div className="vc-scroll-paper relative overflow-hidden">
        <svg aria-hidden="true" className="vc-scroll-path" viewBox="0 0 1000 120" preserveAspectRatio="none">
          <path d="M0 78C80 60 140 100 230 82S380 52 470 76S640 104 730 80S900 56 1000 74" />
        </svg>
        <ul ref={strip} className="vc-scroll-strip relative flex gap-6 overflow-x-auto px-10 pb-12 pt-14">
          {showrooms.map((showroom, index) => (
            <House
              key={showroom.id}
              showroom={showroom}
              index={index}
              open={openIds.has(showroom.id)}
              active={showroom.id === activeId}
              onHover={onHover}
            />
          ))}
        </ul>
      </div>
      <div className="mt-3 flex justify-center gap-3">
        <button type="button" onClick={() => scrollBy(-1)} className="vc-scroll-btn" aria-label="Cuộn tranh sang trái">
          ‹
        </button>
        <button type="button" onClick={() => scrollBy(1)} className="vc-scroll-btn" aria-label="Cuộn tranh sang phải">
          ›
        </button>
      </div>
    </section>
  );
}
