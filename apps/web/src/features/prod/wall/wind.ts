import { useCallback, useEffect, useRef } from 'react';

// "Wind" on the fan wall: a fast pointer stroke (desktop) or a scroll (phone) pushes nearby fans,
// which swing back on their strings like damped pendulums. One rAF loop for the whole wall, and it
// sleeps once every fan is still. Off under prefers-reduced-motion.

export interface Swing {
  angle: number;
  velocity: number;
}

const STIFFNESS = 0.03;
const DAMPING = 0.93;
const MAX_ANGLE = 14;
const REST = 0.02;
/** Pointer reach of a gust, in CSS px. */
export const GUST_RADIUS = 260;

/** One frame of a damped pendulum. Pure, for tests. */
export function stepSwing({ angle, velocity }: Swing): Swing {
  const v = (velocity - STIFFNESS * angle) * DAMPING;
  const a = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, angle + v));
  return { angle: a, velocity: v };
}

export function atRest({ angle, velocity }: Swing) {
  return Math.abs(angle) < REST && Math.abs(velocity) < REST;
}

/** Push from a pointer moving at `speed` px/ms, `distance` px away from the fan. */
export function gust(speed: number, distance: number) {
  const falloff = Math.max(0, 1 - distance / GUST_RADIUS);
  return Math.max(-2.4, Math.min(2.4, speed * 0.9)) * falloff * falloff;
}

interface Fan {
  swing: Swing;
  /** Per-fan lightness: a light paper fan moves more than a heavy silk one. */
  give: number;
}

/**
 * Returns a ref callback to register each swinging element. The swing is written straight to the
 * element's `transform`: a custom property (`--gust`) is inherited, so changing it every frame made
 * the browser restyle each fan's whole subtree (~1.5 s of style recalc per 4 s scroll at 4× CPU).
 */
export function useWind(container: React.RefObject<HTMLElement | null>) {
  const fans = useRef(new Map<HTMLElement, Fan>());
  const frame = useRef(0);
  // Fans on screen, kept by an IntersectionObserver so a scroll never measures every fan.
  const visible = useRef(new Set<HTMLElement>());
  const observer = useRef<IntersectionObserver | null>(null);

  const loop = useCallback(() => {
    let moving = false;
    for (const [element, fan] of fans.current) {
      if (!element.isConnected) {
        fans.current.delete(element);
        visible.current.delete(element);
        observer.current?.unobserve(element);
        continue;
      }
      if (atRest(fan.swing)) continue;
      fan.swing = stepSwing(fan.swing);
      element.style.transform = atRest(fan.swing) ? '' : `rotate(${fan.swing.angle.toFixed(2)}deg)`;
      moving = true;
    }
    frame.current = moving ? requestAnimationFrame(loop) : 0;
  }, []);

  const push = useCallback(
    (fan: Fan, amount: number) => {
      if (Math.abs(amount) < 0.01) return;
      fan.swing = { ...fan.swing, velocity: fan.swing.velocity + amount * fan.give };
      if (!frame.current) frame.current = requestAnimationFrame(loop);
    },
    [loop],
  );

  useEffect(() => {
    const root = container.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let last: { x: number; t: number } | null = null;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const now = event.timeStamp;
      if (last && now > last.t) {
        const speed = (event.clientX - last.x) / (now - last.t);
        for (const [element, fan] of fans.current) {
          const box = element.getBoundingClientRect();
          const distance = Math.hypot(
            box.left + box.width / 2 - event.clientX,
            box.top + box.height / 3 - event.clientY,
          );
          push(fan, gust(speed, distance));
        }
      }
      last = { x: event.clientX, t: now };
    };
    const onLeave = () => {
      last = null;
    };
    let lastY = window.scrollY;
    const onScroll = () => {
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      const amount = Math.max(-1.6, Math.min(1.6, dy * 0.035));
      for (const element of visible.current) {
        const fan = fans.current.get(element);
        if (fan) push(fan, amount);
      }
    };
    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    const seen = visible.current;
    const io =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver((entries) => {
            for (const entry of entries) {
              const target = entry.target as HTMLElement;
              if (entry.isIntersecting && target.isConnected) seen.add(target);
              else seen.delete(target);
            }
          });
    observer.current = io;
    for (const element of fans.current.keys()) io?.observe(element);
    return () => {
      io?.disconnect();
      observer.current = null;
      seen.clear();
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [container, push]);

  return useCallback((element: HTMLElement | null, give = 1) => {
    if (!element) return;
    if (!fans.current.has(element)) {
      fans.current.set(element, { swing: { angle: 0, velocity: 0 }, give });
      // Before the effect runs there is no observer yet; the effect observes every fan it finds.
      observer.current?.observe(element);
    }
  }, []);
}
