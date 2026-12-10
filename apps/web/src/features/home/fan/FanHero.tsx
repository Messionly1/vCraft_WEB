import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../shared/auth/AuthProvider';
import { homeFor } from '../../../shared/auth/workspace';
import { playFanSound, useSoundSetting } from '../../../shared/lib/fanSound';
import { prefetchRoute } from '../../../shared/lib/prefetch';
import { supportsViewTransitions } from '../../../shared/lib/viewTransition';
import { ButtonLink, FanPattern, cn } from '../../../shared/ui';
import { CHAPTERS, type FanChapter } from './chapters';
import { FanArt } from './FanArt';
import { chapterAt, clamp01, easeOutCubic, openFromDrag, settleTarget, toPolar } from './geometry';

const STORAGE_KEY = 'vcraft:fan-open';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

function wasOpened() {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function remember(open: boolean) {
  try {
    if (open) sessionStorage.setItem(STORAGE_KEY, '1');
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private mode: the fan simply starts folded next time.
  }
}

interface Drag {
  pointerId: number;
  x: number;
  y: number;
  startOpen: number;
  startAngle: number;
  moved: boolean;
}

/** SCR-01 hero: a folded fan the visitor spreads by hand; each fold group opens a chapter. */
export function FanHero() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const uid = useId();
  const reduced = useRef(prefersReducedMotion());
  const [open, setOpenState] = useState(() => (reduced.current || wasOpened() ? 1 : 0));
  const [active, setActive] = useState(-1);
  const openRef = useRef(open);
  const svgBox = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const frame = useRef(0);

  const setOpen = useCallback((value: number) => {
    openRef.current = value;
    setOpenState(value);
  }, []);

  const stop = () => cancelAnimationFrame(frame.current);

  const animateTo = useCallback(
    (target: number, then?: () => void, speed = 1) => {
      stop();
      const from = openRef.current;
      if (reduced.current || from === target) {
        setOpen(target);
        then?.();
        return;
      }
      const duration = (250 + 650 * Math.abs(target - from)) / speed;
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        setOpen(from + (target - from) * easeOutCubic(t));
        if (t < 1) frame.current = requestAnimationFrame(step);
        else then?.();
      };
      frame.current = requestAnimationFrame(step);
    },
    [setOpen],
  );

  const settle = useCallback(
    (target: 0 | 1) => {
      if (target !== openRef.current) playFanSound(target === 1 ? 'open' : 'fold');
      remember(target === 1);
      if (target === 0) setActive(-1);
      animateTo(target);
    },
    [animateTo],
  );

  // A short "peek" on first visit hints that the fan can be spread.
  useEffect(() => {
    if (openRef.current > 0 || reduced.current) return;
    const timer = window.setTimeout(() => animateTo(0.16, () => animateTo(0)), 900);
    return () => {
      window.clearTimeout(timer);
      stop();
    };
  }, [animateTo]);

  /** Pointer position in the fan's own coordinates (pivot at 0, 0). */
  const pointer = (event: PointerEvent) => {
    const svg = svgBox.current?.querySelector('svg');
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return { angle: 0, radius: 0 };
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return toPolar(point.x, point.y);
  };

  /** A few degrees of 3D tilt towards the mouse (decoration; never while dragging). */
  const tilt = (event?: PointerEvent<HTMLDivElement>) => {
    const svg = svgBox.current?.firstElementChild as HTMLElement | null | undefined;
    if (!svg) return;
    if (!event || reduced.current || drag.current || event.pointerType !== 'mouse') {
      svg.style.transform = '';
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    svg.style.transform = `perspective(1400px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg)`;
  };

  const go = (chapter: FanChapter) => {
    if (chapter.to.startsWith('#')) {
      document
        .getElementById(chapter.to.slice(1))
        ?.scrollIntoView({ behavior: reduced.current ? 'auto' : 'smooth', block: 'start' });
    } else {
      leaveTo(chapter.to);
    }
  };

  /**
   * Leaving for another page: the fan folds, then shrinks into the logo of the header while the
   * next page fades in (View Transitions; the logo takes the name `vc-fan`, see index.css).
   */
  const leaveTo = (to: string) => {
    const box = svgBox.current;
    if (!box || reduced.current || !supportsViewTransitions()) {
      navigate(to);
      return;
    }
    setActive(-1);
    if (openRef.current > 0) playFanSound('fold');
    animateTo(
      0,
      () => {
        const root = document.documentElement;
        box.style.viewTransitionName = 'vc-fan';
        const transition = document.startViewTransition(async () => {
          navigate(to);
          // Resolve once the home page (and so the fan) is gone, then let the logo take the name.
          for (let i = 0; i < 60 && box.isConnected; i++) {
            await new Promise((resolve) => setTimeout(resolve, 10));
          }
          root.dataset.vt = 'fan';
        });
        transition.finished.finally(() => delete root.dataset.vt);
      },
      2.2,
    );
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    stop();
    drag.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startOpen: openRef.current,
      startAngle: pointer(event).angle,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    const { angle, radius } = pointer(event);
    tilt(event);
    if (!current || current.pointerId !== event.pointerId) {
      if (openRef.current === 1 && event.pointerType === 'mouse') {
        setActive(chapterAt(angle, radius, CHAPTERS.length));
      }
      return;
    }
    if (!current.moved && Math.hypot(event.clientX - current.x, event.clientY - current.y) < 6)
      return;
    current.moved = true;
    setActive(-1);
    setOpen(openFromDrag(current.startOpen, current.startAngle, angle));
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    drag.current = null;
    if (current.moved) {
      settle(settleTarget(current.startOpen, openRef.current));
      return;
    }
    if (openRef.current < 1) {
      settle(1);
      return;
    }
    const { angle, radius } = pointer(event);
    const index = chapterAt(angle, radius, CHAPTERS.length);
    if (index >= 0) go(CHAPTERS[index]!);
  };

  const onPointerCancel = () => {
    const current = drag.current;
    drag.current = null;
    if (current?.moved) settle(settleTarget(current.startOpen, openRef.current));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const delta = { ArrowRight: 0.1, ArrowUp: 0.1, ArrowLeft: -0.1, ArrowDown: -0.1 }[event.key];
    if (delta !== undefined) {
      event.preventDefault();
      stop();
      const next = clamp01(Math.round((openRef.current + delta) * 10) / 10);
      setOpen(next);
      remember(next === 1);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      settle(event.key === 'End' ? 1 : 0);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      settle(openRef.current === 1 ? 0 : 1);
    }
  };

  // Hovering a chapter that is a page: fetch that page's code ahead of the click.
  useEffect(() => {
    const target = CHAPTERS[active]?.to;
    if (target && !target.startsWith('#')) prefetchRoute(target);
  }, [active]);

  const isOpen = open === 1;
  const [soundOn, toggleSound] = useSoundSetting();
  const shown = active >= 0 ? CHAPTERS[active] : undefined;

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className="relative isolate overflow-hidden bg-ink text-paper-light"
    >
      <FanPattern density="sparse" opacity={0.06} className="-z-10 text-brand-300" />
      <div className="mx-auto flex max-w-page flex-col items-center px-4 pb-12 pt-8 text-center sm:px-6 sm:pt-12">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-300 sm:text-sm">
          Làng nghề quạt Chàng Sơn · Xã Tây Phương · Hà Nội
        </p>
        <h1
          id={`${uid}-title`}
          className="mt-4 text-4xl font-semibold text-paper-light sm:text-6xl"
        >
          Làng quạt Chàng Sơn
        </h1>
        <p className="mt-3 font-display text-lg italic text-brand-200 sm:text-2xl">
          “Mỗi nếp gấp là một câu chuyện”
        </p>
        <p className="mt-4 max-w-xl leading-relaxed text-paper-light/85">
          Khám phá các hộ làm quạt, xem mẫu quạt thủ công và gửi yêu cầu báo giá cho đơn hàng sỉ.
        </p>

        <div
          ref={svgBox}
          role="slider"
          tabIndex={0}
          aria-label="Độ mở của quạt. Mở hết để xem các chương"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(open * 100)}
          aria-valuetext={
            isOpen ? 'Quạt đã mở' : open === 0 ? 'Quạt đang gập' : `Mở ${Math.round(open * 100)}%`
          }
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onPointerLeave={() => {
            tilt();
            if (!drag.current) setActive(-1);
          }}
          onKeyDown={onKeyDown}
          className={cn(
            'mt-4 w-full max-w-3xl touch-pan-y rounded-card outline-offset-4 focus-visible:outline-brand-300',
            drag.current
              ? 'cursor-grabbing'
              : isOpen && active >= 0
                ? 'cursor-pointer'
                : 'cursor-grab',
          )}
        >
          <FanArt open={open} active={active} uid={uid} />
        </div>

        <div className="mt-4 min-h-[7.5rem] max-w-xl" aria-live="polite">
          {shown ? (
            <>
              <p className="font-display text-xl font-semibold text-paper-light sm:text-2xl">
                {shown.name}
              </p>
              <p className="mt-2 leading-relaxed text-paper-light/85">{shown.text}</p>
            </>
          ) : isOpen ? (
            <p className="leading-relaxed text-paper-light/85">
              Rê chuột hoặc chạm vào một nhóm nếp quạt để mở chương đó.
            </p>
          ) : (
            <p className="leading-relaxed text-paper-light/85">
              Kéo sang hai bên hoặc bấm vào chiếc quạt để mở.
            </p>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => settle(isOpen ? 0 : 1)}
            className="inline-flex min-h-touch items-center rounded-control border border-paper-light/40 px-4 text-sm font-semibold text-paper-light transition-colors duration-fast hover:bg-paper-light/10"
          >
            {isOpen ? 'Gập quạt' : 'Mở quạt'}
          </button>
          <button
            type="button"
            aria-pressed={soundOn}
            onClick={() => {
              toggleSound();
              if (!soundOn) window.setTimeout(() => playFanSound('open'), 0);
            }}
            className="inline-flex min-h-touch items-center gap-2 rounded-control px-3 text-sm text-paper-light/85 hover:text-paper-light"
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 10v4h4l5 4V6L8 10Z" />
              {soundOn ? (
                <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />
              ) : (
                <path d="m17 9 5 6m0-6-5 6" />
              )}
            </svg>
            {soundOn ? 'Tắt tiếng quạt' : 'Bật tiếng quạt'}
          </button>
          <a
            href="#cau-chuyen"
            className="inline-flex min-h-touch items-center rounded-control px-4 text-sm text-paper-light/85 underline-offset-4 hover:underline"
          >
            Bỏ qua, xem nội dung
          </a>
          {user && (
            <ButtonLink variant="secondary" to={homeFor(user)}>
              Khu vực làm việc
            </ButtonLink>
          )}
        </div>

        <nav aria-label="Khám phá làng nghề" className="mt-8 w-full">
          <ol className="flex flex-wrap justify-center gap-2">
            {CHAPTERS.map((chapter, index) => {
              const content = (
                <>
                  <span className="font-display text-brand-300">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {chapter.name}
                </>
              );
              const className = cn(
                'inline-flex min-h-touch items-center gap-2 rounded-control border px-3 text-sm transition-colors duration-fast',
                index === active
                  ? 'border-brand-300 bg-brand-300/15 text-paper-light'
                  : 'border-paper-light/20 text-paper-light/85 hover:border-brand-300',
              );
              const events = {
                onMouseEnter: () => isOpen && setActive(index),
                onMouseLeave: () => setActive(-1),
                onFocus: () => isOpen && setActive(index),
                onBlur: () => setActive(-1),
              };
              return (
                <li key={chapter.id}>
                  {chapter.to.startsWith('#') ? (
                    <a
                      href={chapter.to}
                      className={className}
                      {...events}
                      onClick={(event) => {
                        event.preventDefault();
                        go(chapter);
                      }}
                    >
                      {content}
                    </a>
                  ) : (
                    <Link
                      to={chapter.to}
                      className={className}
                      {...events}
                      onClick={(event) => {
                        if (
                          event.button ||
                          event.metaKey ||
                          event.ctrlKey ||
                          event.shiftKey ||
                          event.altKey
                        ) {
                          return;
                        }
                        event.preventDefault();
                        leaveTo(chapter.to);
                      }}
                    >
                      {content}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </section>
  );
}
