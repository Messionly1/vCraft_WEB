// Xem ảnh lớn cho thư viện ảnh (FR-MEDIA-09): bấm ảnh để mở, lướt trái/phải (vuốt, phím mũi tên, nút),
// Esc hoặc bấm nền để đóng. Thẻ <dialog> gốc mở bằng showModal(): trình duyệt tự khóa tiêu điểm,
// đóng xong trả tiêu điểm về ảnh đã bấm.
import { useCallback, useEffect, useRef } from 'react';
import type { Schemas } from '../api/client';
import { cn } from './cn';
import { ImageFrame } from './ImageFrame';

type Image = Schemas['ImageRef'];

const SWIPE_PX = 48;

function Arrow({ dir }: { dir: 'prev' | 'next' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path
        d={dir === 'prev' ? 'm15 5-7 7 7 7' : 'm9 5 7 7-7 7'}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Lightbox({
  images,
  index,
  onIndexChange,
  onClose,
  alt,
}: {
  images: Image[];
  /** Ảnh đang xem; `null` là đóng. */
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  alt: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<number | null>(null);
  // Vừa vuốt xong thì cú click theo sau không được tính là bấm nền để đóng.
  const swiped = useRef(false);
  const wheelAt = useRef(0);
  const open = index !== null && images.length > 0;
  const current = open ? Math.min(index, images.length - 1) : 0;
  const many = images.length > 1;

  const go = useCallback(
    (step: number) => onIndexChange((current + step + images.length) % images.length),
    [current, images.length, onIndexChange],
  );

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!many) return;
    if (event.key === 'ArrowLeft') go(-1);
    else if (event.key === 'ArrowRight') go(1);
    else return;
    event.preventDefault();
  };

  const image = open ? images[current] : undefined;
  const label = image?.alt?.trim() || alt;

  return (
    <dialog
      ref={dialog}
      aria-label={`Ảnh ${current + 1} trên ${images.length}: ${label}`}
      onClose={onClose}
      onKeyDown={onKeyDown}
      // Bấm vào nền tối (chính thẻ dialog, không phải nội dung) thì đóng.
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-ink/90"
    >
      {image && (
        <div
          className="flex h-full flex-col text-paper-light"
          onClick={(event) => event.target === event.currentTarget && onClose()}
        >
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <p className="text-sm tabular-nums" aria-live="polite">
              {current + 1} / {images.length}
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="grid min-h-touch min-w-touch place-items-center rounded-full hover:bg-paper-light/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-paper-light"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div
            className="relative flex min-h-0 flex-1 touch-pan-y items-center justify-center px-2 sm:px-16"
            onClick={(event) => {
              if (swiped.current) swiped.current = false;
              else if (event.target === event.currentTarget) onClose();
            }}
            onPointerDown={(event) => {
              // Bấm nút ‹ › hay dải ảnh thì không tính là vuốt.
              start.current = (event.target as Element).closest('button') ? null : event.clientX;
              swiped.current = false;
            }}
            onPointerCancel={() => {
              start.current = null;
            }}
            onPointerUp={(event) => {
              if (start.current === null || !many) return;
              const dx = event.clientX - start.current;
              start.current = null;
              if (Math.abs(dx) < SWIPE_PX) return;
              swiped.current = true;
              go(dx < 0 ? 1 : -1);
            }}
            onWheel={(event) => {
              // Vuốt ngang hai ngón trên touchpad: mỗi cú vuốt chuyển một ảnh.
              if (
                !many ||
                Math.abs(event.deltaX) < 30 ||
                Math.abs(event.deltaX) < Math.abs(event.deltaY)
              )
                return;
              const now = Date.now();
              if (now - wheelAt.current < 400) return;
              wheelAt.current = now;
              go(event.deltaX > 0 ? 1 : -1);
            }}
          >
            {!image.isPrivate ? (
              <img
                key={image.id}
                src={image.urls.large}
                srcSet={`${image.urls.medium} 800w, ${image.urls.large} 1600w`}
                sizes="100vw"
                alt={label}
                draggable={false}
                className="max-h-full max-w-full select-none rounded-control object-contain"
              />
            ) : (
              <ImageFrame
                image={image}
                variant="large"
                ratio="auto"
                alt={label}
                className="max-h-full w-full max-w-4xl"
              />
            )}
            {many && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Ảnh trước"
                  className="absolute left-2 top-1/2 grid min-h-touch min-w-touch -translate-y-1/2 place-items-center rounded-full bg-ink/50 hover:bg-ink/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-paper-light sm:left-4"
                >
                  <Arrow dir="prev" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Ảnh sau"
                  className="absolute right-2 top-1/2 grid min-h-touch min-w-touch -translate-y-1/2 place-items-center rounded-full bg-ink/50 hover:bg-ink/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-paper-light sm:right-4"
                >
                  <Arrow dir="next" />
                </button>
              </>
            )}
          </div>

          {many && (
            <ul
              className="flex justify-center gap-2 overflow-x-auto px-4 py-3"
              aria-label="Chọn ảnh"
            >
              {images.map((item, position) => (
                <li key={item.id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => onIndexChange(position)}
                    aria-label={`Xem ảnh ${position + 1}`}
                    aria-current={position === current}
                    className={cn(
                      'block w-16 overflow-hidden rounded-control border-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-paper-light',
                      position === current
                        ? 'border-paper-light'
                        : 'border-transparent opacity-60 hover:opacity-100',
                    )}
                  >
                    <ImageFrame image={item} variant="thumb" ratio="1/1" alt="" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </dialog>
  );
}
