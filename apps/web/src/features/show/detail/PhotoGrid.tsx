import { useState } from 'react';
import { ImageFrame, Lightbox, cn, type LightboxItem } from '../../../shared/ui';

const zoomable =
  'group relative block w-full overflow-hidden rounded-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark';

function ZoomHint() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-2 right-2 grid h-9 w-9 place-items-center rounded-pill bg-ink/60 text-paper-light opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <circle cx="11" cy="11" r="6" />
        <path d="m20 20-4.5-4.5M11 8v6M8 11h6" />
      </svg>
    </span>
  );
}

/** Gallery of SCR-04: the first photo is large on sm+, every photo opens the lightbox. */
export function PhotoGrid({ items, label }: { items: LightboxItem[]; label: string }) {
  const [index, setIndex] = useState<number | null>(null);
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {items.map((item, position) => {
          const featured = position === 0 && items.length > 2;
          return (
            <li key={item.image.id} className={cn(featured && 'col-span-2 sm:row-span-2')}>
              <button
                type="button"
                className={zoomable}
                onClick={() => setIndex(position)}
                aria-label={`Xem ảnh ${position + 1} / ${items.length} cỡ lớn`}
              >
                <span className="block transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                  <ImageFrame
                    image={item.image}
                    alt={item.alt}
                    variant={featured ? 'large' : 'medium'}
                    sizes={
                      featured
                        ? '(min-width: 1024px) 480px, (min-width: 640px) 66vw, 100vw'
                        : undefined
                    }
                    ratio="4/3"
                    className="rounded-card"
                  />
                </span>
                <ZoomHint />
              </button>
            </li>
          );
        })}
      </ul>
      <Lightbox items={items} index={index} onIndexChange={setIndex} label={label} />
    </>
  );
}

/** A single image that opens a lightbox over a list (certificates). */
export function ZoomableImage({
  items,
  position,
  onOpen,
}: {
  items: LightboxItem[];
  position: number;
  onOpen: (position: number) => void;
}) {
  const item = items[position];
  if (!item) return null;
  return (
    <button
      type="button"
      className={zoomable}
      onClick={() => onOpen(position)}
      aria-label={`Xem ảnh ${item.alt} cỡ lớn`}
    >
      <ImageFrame image={item.image} alt={item.alt} variant="thumb" ratio="4/3" fit="contain" />
      <ZoomHint />
    </button>
  );
}
