import { useEffect, useId, useRef, type ReactNode } from 'react';
import { loadBrushFont } from '../../../shared/lib/brushFont';
import { cn } from '../../../shared/ui';

// Shared art of the "Đêm hội làng" scenes on SCR-01: the evening after the hero's red sun. Everything here is
// decoration (aria-hidden) and only animates transform / opacity or a canvas that sleeps when unseen.

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** Seconds a sparks canvas stays alive each time it scrolls into view; then it rests on its last frame. */
const LIVE_SECONDS = 18;

type SparkMode = 'fireflies' | 'embers';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

const GLOW: Record<SparkMode, [string, string]> = {
  fireflies: ['rgba(250,255,200,1)', 'rgba(214,236,120,0.85)'],
  embers: ['rgba(255,244,200,1)', 'rgba(255,150,60,0.9)'],
};

/**
 * Fireflies drifting over the lane, or embers rising from the hall's incense. One canvas, about 30 fps,
 * started after the page has loaded, only while on screen and for {@link LIVE_SECONDS} per visit.
 */
export function NightSparks({ mode, className }: { mode: SparkMode; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const reduced = prefersReducedMotion();
    const glow = document.createElement('canvas');
    glow.width = glow.height = 32;
    const g = glow.getContext('2d')!;
    const [core, rim] = GLOW[mode];
    const halo = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    halo.addColorStop(0, core);
    halo.addColorStop(0.28, rim);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, 32, 32);

    let width = 0;
    let height = 0;
    let sparks: Spark[] = [];
    const spawn = (anywhere: boolean): Spark => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : height + 10,
      vx: (Math.random() - 0.5) * (mode === 'fireflies' ? 16 : 6),
      vy: mode === 'fireflies' ? (Math.random() - 0.5) * 10 : -(10 + Math.random() * 22),
      size: mode === 'fireflies' ? 1.6 + Math.random() * 1.8 : 0.8 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
    });
    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = el.clientWidth;
      height = el.clientHeight;
      el.width = Math.round(width * ratio);
      el.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.round(Math.min(mode === 'fireflies' ? 26 : 40, (width * height) / 26000));
      sparks = Array.from({ length: count }, () => spawn(true));
    };
    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const s of sparks) {
        const blink =
          mode === 'fireflies'
            ? Math.max(0, Math.sin(time / 700 + s.phase)) ** 2
            : 0.4 + 0.6 * Math.abs(Math.sin(time / 500 + s.phase));
        ctx.globalAlpha = blink;
        const d = s.size * 7;
        ctx.drawImage(glow, s.x - d / 2, s.y - d / 2, d, d);
      }
      ctx.globalAlpha = 1;
    };

    let frame = 0;
    let last = 0;
    let running = false;
    let stopAt = 0;
    const step = (now: number) => {
      if (!running) return;
      if (now > stopAt) {
        running = false;
        return;
      }
      frame = requestAnimationFrame(step);
      if (last && now - last < 32) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i]!;
        const sway = Math.sin(now / 1100 + s.phase) * (mode === 'fireflies' ? 14 : 8);
        s.x += (s.vx + sway) * dt;
        s.y += (s.vy + (mode === 'fireflies' ? Math.cos(now / 1300 + s.phase) * 8 : 0)) * dt;
        if (s.y < -20 || s.y > height + 20 || s.x < -20 || s.x > width + 20)
          sparks[i] = spawn(false);
      }
      draw(now);
    };
    const run = (on: boolean) => {
      if (reduced) return;
      if (on && !running) {
        running = true;
        last = 0;
        stopAt = performance.now() + LIVE_SECONDS * 1000;
        frame = requestAnimationFrame(step);
      } else if (!on && running) {
        running = false;
        cancelAnimationFrame(frame);
      }
    };

    resize();
    draw(1200);
    const sizer = new ResizeObserver(() => {
      resize();
      draw(1200);
    });
    sizer.observe(el);
    let inView = false;
    let ready = document.readyState === 'complete';
    const seen = new IntersectionObserver(([entry]) => {
      inView = !!entry?.isIntersecting;
      if (ready) run(inView && !document.hidden);
    });
    seen.observe(el);
    const onLoad = () => {
      ready = true;
      run(inView && !document.hidden);
    };
    if (!ready) window.addEventListener('load', onLoad, { once: true });
    const onVisibility = () => run(ready && inView && !document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('load', onLoad);
      document.removeEventListener('visibilitychange', onVisibility);
      run(false);
      sizer.disconnect();
      seen.disconnect();
    };
  }, [mode]);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
    />
  );
}

/** A silk lantern: red body, gold caps and tassel. Unlit lanterns hang dark, without the glow. */
export function Lantern({ lit = true, className }: { lit?: boolean; className?: string }) {
  return (
    <span aria-hidden="true" className={cn('vc-night-lantern', !lit && 'is-out', className)}>
      <span className="vc-night-lantern-cap" />
      <span className="vc-night-lantern-body" />
      <span className="vc-night-lantern-cap is-low" />
      <span className="vc-night-lantern-tassel" />
    </span>
  );
}

const TILE_LINES = Array.from({ length: 23 }, (_, i) => {
  const x = 30 + i * 8;
  // Tiles fan out a little toward the eaves, as on a curved roof.
  const lean = (x - 120) * 0.12;
  return `M${x} 21 Q ${x + lean * 0.4} 40 ${x + lean} 57`;
}).join(' ');

/**
 * A tiled roof with upturned dragon-tail eaves (đầu đao) and a pearl on the ridge, drawn in silhouette
 * with a rim of evening light. Stretches to its box.
 */
export function TileRoof({ className, rim = '#e58a4a' }: { className?: string; rim?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 240 72"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M58 20 H182 C 196 34 214 44 236 44 C 230 52 220 57 208 59 H32 C 20 57 10 52 4 44 C 26 44 44 34 58 20 Z"
        fill="#3a1610"
      />
      <path d={TILE_LINES} fill="none" stroke="#24100b" strokeWidth="1.6" opacity="0.8" />
      <path
        d="M4 44 C 26 44 44 34 58 20 M182 20 C 196 34 214 44 236 44"
        fill="none"
        stroke={rim}
        strokeWidth="1.4"
        opacity="0.75"
      />
      <path d="M28 59 H212 L206 66 H34 Z" fill="#24100b" />
      <path d="M52 15 H188 L182 21 H58 Z" fill="#4d1d12" />
      <path d="M52 15 H188" stroke={rim} strokeWidth="1.2" opacity="0.6" />
      {/* Dragon-tail eaves curling up */}
      <path
        d="M6 45 C -2 40 -2 28 10 24 C 8 30 10 34 16 36"
        fill="none"
        stroke="#3a1610"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M234 45 C 242 40 242 28 230 24 C 232 30 230 34 224 36"
        fill="none"
        stroke="#3a1610"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M52 15 C 46 12 44 6 50 3 M188 15 C 194 12 196 6 190 3"
        fill="none"
        stroke="#4d1d12"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Pearl on the ridge between two flame curls */}
      <circle cx="120" cy="9" r="4.6" fill="#e0452c" />
      <circle cx="118.6" cy="7.6" r="1.4" fill="#ffd6a0" />
      <path
        d="M112 13 C 106 12 104 8 108 5 M128 13 C 134 12 136 8 132 5"
        fill="none"
        stroke="#c9963f"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Scene heading: a small spaced kicker, the name brushed in gold leaf, then a quiet italic line.
 * The h2 carries `id` for the section's aria-labelledby.
 */
export function BrushHeading({
  id,
  kicker,
  title,
  sub,
  center,
  children,
}: {
  id: string;
  kicker: string;
  title: string;
  sub: string;
  center?: boolean;
  children?: ReactNode;
}) {
  useEffect(() => void loadBrushFont(), []);
  return (
    <div className={cn('vc-night-head', center && 'is-center')}>
      <p className="vc-night-kicker">{kicker}</p>
      <h2 id={id} className="vc-night-title">
        <span className="vc-night-brush">{title}</span>
        <span className="vc-night-sub">{sub}</span>
      </h2>
      {children}
    </div>
  );
}

/** A torn rice-paper edge in `currentColor`, laid along the top or bottom of a scene. */
export function TornEdge({ side, className }: { side: 'top' | 'bottom'; className?: string }) {
  return (
    <svg
      viewBox="0 0 1600 60"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={cn(
        'pointer-events-none absolute inset-x-0 h-8 w-full sm:h-12',
        side === 'top' ? 'top-0 rotate-180' : 'bottom-0',
        className,
      )}
    >
      <path
        d="M0 40Q80 22 160 34T330 30Q420 44 500 28T690 34Q780 18 870 32T1050 30Q1150 42 1240 26T1420 32Q1510 20 1600 30V60H0Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** A stable DOM id prefix for SVG defs in one component instance. */
export function useSvgId(prefix: string): string {
  return `${prefix}-${useId().replace(/:/g, '')}`;
}
