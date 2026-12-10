import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { playCraftSound } from '../../../shared/lib/fanSound';
import { cn } from '../../../shared/ui';

/**
 * SCR-05 "Soi đèn": dims the page and lights the photo warmly from behind, as a buyer holds a fan
 * up to a lamp to judge the paper and the ribs. It is a simulation on the photo (glow, paper grain,
 * vignette), said so in the caption; the light follows the pointer like a lamp being moved.
 */
export function Backlight({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false);
  const [lamp, setLamp] = useState({ x: 50, y: 62 });
  const box = useRef<HTMLDivElement>(null);
  const [hole, setHole] = useState<DOMRect | null>(null);

  // The dimming lives in <body> (above the sticky header) and leaves a hole over the photo.
  useEffect(() => {
    if (!on) return;
    const measure = () => setHole(box.current?.getBoundingClientRect() ?? null);
    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [on]);

  useEffect(() => {
    if (!on) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOn(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [on]);

  const toggle = () => {
    setOn((value) => !value);
    playCraftSound('chot');
  };

  return (
    <>
      {on &&
        hole &&
        createPortal(
          <div
            aria-hidden="true"
            className="vc-backlit-dim pointer-events-none fixed z-40 rounded-card"
            style={{
              left: hole.left,
              top: hole.top,
              width: hole.width,
              height: hole.height,
              boxShadow: '0 0 0 200vmax rgb(30 22 15 / 0.8)',
            }}
          />,
          document.body,
        )}
      <div
        ref={box}
        className={cn('relative', on && 'vc-backlit')}
        onPointerMove={(event) => {
          if (!on) return;
          const rect = event.currentTarget.getBoundingClientRect();
          setLamp({
            x: ((event.clientX - rect.left) / rect.width) * 100,
            y: ((event.clientY - rect.top) / rect.height) * 100,
          });
        }}
        style={{ '--lx': `${lamp.x}%`, '--ly': `${lamp.y}%` } as React.CSSProperties}
      >
        {children}
        {on && (
          <>
            <span aria-hidden="true" className="vc-backlit-glow" />
            <span aria-hidden="true" className="vc-backlit-fiber" />
          </>
        )}
        <button
          type="button"
          aria-pressed={on}
          onClick={toggle}
          className={cn(
            'absolute right-3 top-3 z-10 inline-flex min-h-touch items-center gap-2 rounded-pill border px-3 text-sm font-medium shadow-raised backdrop-blur',
            on
              ? 'border-brand-300 bg-ink/80 text-brand-100'
              : 'border-paper-edge bg-paper-light/90 text-ink hover:border-brand',
          )}
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <path d="M12 3v2M5.6 5.6 7 7M3 12h2M19 12h2M17 7l1.4-1.4" />
            <path d="M8 14a4 4 0 1 1 8 0c0 1.5-1 2.3-1.5 3h-5C9 16.3 8 15.5 8 14ZM10 20h4" />
          </svg>
          {on ? 'Tắt đèn' : 'Soi đèn'}
        </button>
        {on && (
          <p className="absolute inset-x-3 bottom-3 z-10 rounded-control bg-ink/75 px-3 py-1.5 text-center text-sm text-paper-light">
            Mô phỏng ánh đèn sau mặt quạt · rê chuột để dời ngọn đèn · Esc để tắt
          </p>
        )}
      </div>
    </>
  );
}
