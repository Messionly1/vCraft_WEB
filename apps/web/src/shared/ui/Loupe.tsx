// Kính lúp cho ảnh sản phẩm: rê chuột (hoặc giữ ngón tay) để soi vân giấy, nét vẽ.
// Luôn lấy bản `large` (1.600 px) để phóng mà không vỡ; ảnh riêng tư hoặc ảnh không đủ chi tiết thì bỏ qua.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Schemas } from '../api/client';
import { cn } from './cn';
import { loupeBackground, loupeWorthIt, loupeZoom } from './loupeMath';

const LENS = 176;
const HOLD_MS = 280;

export function Loupe({
  image,
  children,
  className,
}: {
  image?: Schemas['ImageRef'] | null;
  children: ReactNode;
  className?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const hold = useRef<number>();
  const [point, setPoint] = useState<{ x: number; y: number; touch: boolean } | null>(null);
  const [used, setUsed] = useState(false);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const src = image && !image.isPrivate ? image.urls.large : undefined;

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const sizer = new ResizeObserver(measure);
    sizer.observe(el);
    return () => sizer.disconnect();
  }, []);

  // Not measured yet, or the file is no sharper than the frame: plain image, no lens.
  const active =
    !!src && !!size && loupeWorthIt(size.w, size.h, image?.width, image?.height);

  // While the lens is up under a finger, the page must not scroll.
  useEffect(() => {
    const el = frame.current;
    if (!el || !point?.touch) return;
    const stop = (event: TouchEvent) => event.preventDefault();
    el.addEventListener('touchmove', stop, { passive: false });
    return () => el.removeEventListener('touchmove', stop);
  }, [point?.touch]);

  useEffect(() => () => window.clearTimeout(hold.current), []);

  if (!src || !active)
    return (
      <div ref={frame} className={className}>
        {children}
      </div>
    );

  const locate = (event: React.PointerEvent) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType !== 'touch') return;
    const at = locate(event);
    window.clearTimeout(hold.current);
    hold.current = window.setTimeout(() => {
      setPoint({ ...at, touch: true });
      setUsed(true);
    }, HOLD_MS);
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const at = locate(event);
    if (event.pointerType === 'touch') {
      if (point?.touch) setPoint({ ...at, touch: true });
      return;
    }
    setPoint({ ...at, touch: false });
    setUsed(true);
  };
  const close = () => {
    window.clearTimeout(hold.current);
    setPoint(null);
  };

  const rect = frame.current?.getBoundingClientRect();
  const zoom = rect ? loupeZoom(rect.width, image?.width) : 2;
  const bg =
    point && rect
      ? loupeBackground({
          frameW: rect.width,
          frameH: rect.height,
          imageW: image?.width,
          imageH: image?.height,
          x: point.x,
          y: point.y,
          zoom,
          lens: LENS,
        })
      : null;
  // Above the finger on touch, centred on the cursor otherwise.
  const lift = point?.touch ? LENS * 0.75 : 0;

  return (
    <div
      ref={frame}
      className={cn('relative cursor-zoom-in', className)}
      onPointerEnter={(event) => {
        // Warm the large file before the lens needs it.
        if (event.pointerType !== 'touch') new Image().src = src;
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerLeave={close}
      onPointerUp={close}
      onPointerCancel={close}
      onContextMenu={(event) => point?.touch && event.preventDefault()}
    >
      {children}
      {point && bg && (
        <div
          aria-hidden="true"
          data-loupe-ui
          className="pointer-events-none absolute z-10 rounded-full border-4 border-paper-light bg-paper-dark shadow-xl ring-1 ring-brand-700/30"
          style={{
            width: LENS,
            height: LENS,
            left: point.x - LENS / 2,
            top: point.y - LENS / 2 - lift,
            backgroundImage: `url("${src}")`,
            backgroundRepeat: 'no-repeat',
            backgroundSize: `${bg.width}px ${bg.height}px`,
            backgroundPosition: `${bg.left}px ${bg.top}px`,
          }}
        />
      )}
      <p
        data-loupe-ui
        className={cn(
          'pointer-events-none absolute bottom-2 left-2 rounded-control bg-ink/70 px-2 py-1 text-xs text-paper-light motion-safe:transition-opacity motion-safe:duration-base',
          used && 'opacity-0',
        )}
      >
        <span className="hidden sm:inline">Rê chuột để soi cận</span>
        <span className="sm:hidden">Giữ ngón tay để soi cận</span>
      </p>
    </div>
  );
}
