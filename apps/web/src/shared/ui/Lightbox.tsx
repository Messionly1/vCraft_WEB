import { useCallback, useEffect, useRef, useState } from 'react';
import type { Schemas } from '../api/client';
import { ProtectedImage } from './ProtectedImage';
import { cn } from './cn';

export interface LightboxItem {
  image: Schemas['ImageRef'];
  alt: string;
  /** Short line under the photo, e.g. a milestone name and date. */
  caption?: string;
}

export interface LightboxProps {
  items: LightboxItem[];
  /** Index of the photo on show; `null` keeps the box closed. */
  index: number | null;
  onIndexChange: (index: number | null) => void;
  /** Accessible name of the box, e.g. "Thư viện ảnh của Xưởng quạt Hòa An". */
  label: string;
}

const SWIPE_PX = 48;

/** Wraps an index into [0, length). */
export function wrapIndex(index: number, length: number) {
  return ((index % length) + length) % length;
}

/**
 * Full-screen photo viewer on a native `<dialog>` (focus trap and Esc come from the browser, like
 * ConfirmDialog). Arrow keys and a horizontal swipe move between photos; the large variant (1.600 px)
 * is shown, with srcset so phones take the 800 px one. Neighbours are preloaded.
 */
export function Lightbox({ items, index, onIndexChange, label }: LightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const open = index !== null && items.length > 0;
  const current = open ? items[wrapIndex(index, items.length)] : undefined;
  const count = items.length;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const go = useCallback(
    (step: number) => {
      if (index === null || count < 2) return;
      setLoaded(false);
      onIndexChange(wrapIndex(index + step, count));
    },
    [count, index, onIndexChange],
  );

  // Warm the two neighbours so arrows feel instant on a slow network.
  useEffect(() => {
    if (index === null || count < 2) return;
    for (const step of [1, -1]) {
      const image = items[wrapIndex(index + step, count)]?.image;
      if (image && !image.isPrivate) new Image().src = image.urls.large;
    }
  }, [count, index, items]);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(-1);
    }
  }

  function onPointerUp(event: React.PointerEvent) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  }

  const image = current?.image;
  const navButton =
    'absolute top-1/2 z-10 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-pill bg-black/55 text-2xl text-white backdrop-blur transition hover:bg-black/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white';

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      onClose={() => onIndexChange(null)}
      onCancel={() => onIndexChange(null)}
      onKeyDown={onKeyDown}
      onClick={(event) => {
        // A click on the backdrop (the dialog itself, not its content) closes it.
        if (event.target === event.currentTarget) onIndexChange(null);
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 text-white backdrop:bg-black/90"
    >
      {current && image && (
        <div
          className="relative flex h-full w-full touch-pan-y select-none flex-col items-center justify-center gap-3 p-4 sm:p-10"
          onClick={(event) => {
            if (event.target === event.currentTarget) onIndexChange(null);
          }}
          onPointerDown={(event) => {
            swipeStart.current = { x: event.clientX, y: event.clientY };
          }}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            swipeStart.current = null;
          }}
        >
          <button
            type="button"
            onClick={() => onIndexChange(null)}
            className="absolute right-3 top-3 z-10 grid h-12 w-12 place-items-center rounded-pill bg-black/55 text-2xl text-white hover:bg-black/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            aria-label="Đóng"
          >
            <span aria-hidden="true">×</span>
          </button>
          {count > 1 && (
            <>
              <button
                type="button"
                className={cn(navButton, 'left-2 sm:left-4')}
                onClick={() => go(-1)}
                aria-label="Ảnh trước"
              >
                <span aria-hidden="true">‹</span>
              </button>
              <button
                type="button"
                className={cn(navButton, 'right-2 sm:right-4')}
                onClick={() => go(1)}
                aria-label="Ảnh sau"
              >
                <span aria-hidden="true">›</span>
              </button>
            </>
          )}
          <figure className="flex max-h-full min-h-0 max-w-full flex-col items-center gap-3">
            {image.isPrivate ? (
              <ProtectedImage
                src={image.urls.large}
                alt={current.alt}
                className="max-h-[80dvh] max-w-full rounded-card object-contain"
              />
            ) : (
              <img
                key={image.id}
                src={image.urls.large}
                srcSet={`${image.urls.medium} 800w, ${image.urls.large} 1600w`}
                sizes="100vw"
                width={image.width}
                height={image.height}
                alt={current.alt}
                onLoad={() => setLoaded(true)}
                draggable={false}
                className={cn(
                  'max-h-[80dvh] w-auto max-w-full rounded-card object-contain transition-opacity duration-300 motion-reduce:transition-none',
                  loaded ? 'opacity-100' : 'opacity-60',
                )}
              />
            )}
            <figcaption
              className="max-w-prose text-center text-sm text-white/85"
              aria-live="polite"
            >
              {current.caption && <span className="block">{current.caption}</span>}
              {count > 1 && (
                <span className="text-white/60">
                  Ảnh {wrapIndex(index ?? 0, count) + 1} / {count}
                </span>
              )}
            </figcaption>
          </figure>
        </div>
      )}
    </dialog>
  );
}
