import { useEffect, useRef, type CSSProperties } from 'react';

// Phông nền của hero: đêm sơn mài, mặt trời son sau lưng chiếc quạt, núi xanh ngọc,
// sương trôi, đàn én bay ngang trời, cánh đào rơi và bụi vàng bay lên.
// Toàn bộ là trang trí (aria-hidden); "giảm chuyển động" thì đứng yên.

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  turn: number;
  phase: number;
  petal: boolean;
}

const PETALS = ['#F7A1B8', '#F38BA8', '#FFD1DC', '#E8577A'];

/** Falling peach petals and rising gold dust, on one canvas. */
function HeroSky() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const reduced = prefersReducedMotion();
    // A gold glow drawn once, stamped for every speck (shadowBlur per frame is costly).
    const glow = document.createElement('canvas');
    glow.width = glow.height = 24;
    const g = glow.getContext('2d')!;
    const halo = g.createRadialGradient(12, 12, 0, 12, 12, 12);
    halo.addColorStop(0, 'rgba(255,240,190,1)');
    halo.addColorStop(0.3, 'rgba(246,207,90,0.9)');
    halo.addColorStop(1, 'rgba(246,207,90,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, 24, 24);
    let width = 0;
    let height = 0;
    let motes: Mote[] = [];
    const spawn = (anywhere: boolean): Mote => {
      const petal = Math.random() < 0.45;
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : petal ? -20 : height + 20,
        vx: petal ? 12 + Math.random() * 26 : (Math.random() - 0.5) * 8,
        vy: petal ? 22 + Math.random() * 30 : -(8 + Math.random() * 18),
        size: petal ? 5 + Math.random() * 6 : 1 + Math.random() * 2.2,
        spin: Math.random() * Math.PI * 2,
        turn: (Math.random() - 0.5) * 3,
        phase: Math.random() * Math.PI * 2,
        petal,
      };
    };
    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = el.clientWidth;
      height = el.clientHeight;
      el.width = Math.round(width * ratio);
      el.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.round(Math.min(60, (width * height) / 18000));
      motes = Array.from({ length: count }, () => spawn(true));
    };
    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const m of motes) {
        if (m.petal) {
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(m.spin);
          // A petal tumbling: its width breathes as it turns.
          ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(m.spin * 1.3 + m.phase)));
          ctx.fillStyle = PETALS[Math.floor(m.phase) % PETALS.length]!;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.moveTo(0, -m.size);
          ctx.quadraticCurveTo(m.size, 0, 0, m.size);
          ctx.quadraticCurveTo(-m.size * 0.6, 0, 0, -m.size);
          ctx.fill();
          ctx.restore();
        } else {
          const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(time / 600 + m.phase));
          ctx.globalAlpha = twinkle;
          const d = m.size * 5;
          ctx.drawImage(glow, m.x - d / 2, m.y - d / 2, d, d);
        }
      }
      ctx.globalAlpha = 1;
    };
    let frame = 0;
    let last = 0;
    let running = false;
    const step = (now: number) => {
      if (running) frame = requestAnimationFrame(step);
      // About 30 frames a second is plenty for drifting petals.
      if (last && now - last < 30) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i]!;
        m.x += (m.vx + Math.sin(now / 900 + m.phase) * (m.petal ? 18 : 6)) * dt;
        m.y += m.vy * dt;
        m.spin += m.turn * dt;
        if (m.y > height + 30 || m.y < -30 || m.x > width + 30) motes[i] = spawn(false);
      }
      draw(now);
    };
    const run = (on: boolean) => {
      if (on === running || reduced) return;
      running = on;
      last = 0;
      if (on) frame = requestAnimationFrame(step);
      else cancelAnimationFrame(frame);
    };
    resize();
    draw(0);
    const sizer = new ResizeObserver(() => {
      resize();
      draw(0);
    });
    sizer.observe(el);
    // Start once the page has settled, so the sky never competes with loading.
    let inView = true;
    let started = false;
    const seen = new IntersectionObserver(([entry]) => {
      inView = !!entry?.isIntersecting;
      if (started) run(inView);
    });
    seen.observe(el);
    const begin = () => {
      started = true;
      run(inView && !document.hidden);
    };
    const settle = () => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(begin, { timeout: 4000 });
      else begin();
    };
    let waiting = 0;
    const onLoad = () => {
      waiting = window.setTimeout(settle, 1500);
    };
    if (document.readyState === 'complete') onLoad();
    else window.addEventListener('load', onLoad, { once: true });
    const onVisibility = () => started && run(!document.hidden && inView);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(waiting);
      window.removeEventListener('load', onLoad);
      run(false);
      sizer.disconnect();
      seen.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={canvas} className="absolute inset-0 h-full w-full" />;
}

/**
 * One swallow seen from above, facing right: cobalt back, gold wing tips, red throat.
 * Wings and body are separate layers so the wing beat is a compositor-only transform.
 */
function Swallow({ uid }: { uid: string }) {
  const box = 'absolute inset-0 h-full w-full rotate-90 overflow-visible';
  return (
    <div className="relative aspect-square w-full">
      <div className="vc-wing absolute inset-0">
        <svg viewBox="-60 -60 120 120" className={box}>
          <path d="M-4 -2Q-38 -32-82 -24Q-44 -12-10 6Z" fill={`url(#${uid}-wl)`} />
          <path d="M4 -2Q38 -32 82 -24Q44 -12 10 6Z" fill={`url(#${uid}-wr)`} />
        </svg>
      </div>
      <svg viewBox="-60 -60 120 120" className={box}>
        <path d="M-5 18L-18 58L-2 22L2 22L18 58L5 18Z" fill={`url(#${uid}-tail)`} />
        <ellipse cx="0" cy="6" rx="9" ry="17" fill={`url(#${uid}-body)`} />
        <ellipse cx="0" cy="10" rx="6" ry="10" fill="#FFF6E8" />
        <ellipse cx="0" cy="-6" rx="5.5" ry="4.5" fill="#F0462A" />
      </svg>
    </div>
  );
}

const FLOCK = [
  { top: '14%', delay: '0s', duration: '19s', size: 'w-14 sm:w-16' },
  { top: '22%', delay: '1.4s', duration: '21s', size: 'w-10 sm:w-12' },
  { top: '9%', delay: '2.6s', duration: '23s', size: 'w-9 sm:w-10' },
  { top: '30%', delay: '9s', duration: '20s', size: 'w-12 sm:w-14' },
  { top: '18%', delay: '10.2s', duration: '24s', size: 'w-8 sm:w-9' },
];

export function HeroBackdrop({ uid }: { uid: string }) {
  const root = useRef<HTMLDivElement>(null);

  // Parallax: the layers drift a little with the mouse (CSS variables, no React renders).
  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--mx', ((event.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        el.style.setProperty('--my', ((event.clientY / window.innerHeight) * 2 - 1).toFixed(3));
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="vc-hero-backdrop absolute inset-0 -z-10 overflow-hidden"
    >
      <svg width="0" height="0" className="absolute">
        <defs>
          <linearGradient
            id={`${uid}-wl`}
            x1="0"
            y1="0"
            x2="-82"
            y2="-24"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#4F7BFF" />
            <stop offset="0.55" stopColor="#1A2A8C" />
            <stop offset="0.85" stopColor="#B88A2A" />
            <stop offset="1" stopColor="#F6CF5A" />
          </linearGradient>
          <linearGradient
            id={`${uid}-wr`}
            x1="0"
            y1="0"
            x2="82"
            y2="-24"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#4F7BFF" />
            <stop offset="0.55" stopColor="#1A2A8C" />
            <stop offset="0.85" stopColor="#B88A2A" />
            <stop offset="1" stopColor="#F6CF5A" />
          </linearGradient>
          <linearGradient
            id={`${uid}-tail`}
            x1="0"
            y1="18"
            x2="0"
            y2="58"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#1A2A8C" />
            <stop offset="1" stopColor="#F6CF5A" />
          </linearGradient>
          <radialGradient id={`${uid}-body`} cx="-3" cy="-2" r="20" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#6E95FF" />
            <stop offset="1" stopColor="#1B2C99" />
          </radialGradient>
          <linearGradient id={`${uid}-hill1`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5FA89A" />
            <stop offset="1" stopColor="#1E4F4A" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id={`${uid}-hill2`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2F7468" />
            <stop offset="1" stopColor="#123430" />
          </linearGradient>
        </defs>
      </svg>

      {/* Lacquer night with gold leaf crackle */}
      <div className="vc-hero-lacquer absolute inset-0" />

      {/* Ink-wash mountains in jade, far to near */}
      <svg
        viewBox="0 0 1600 400"
        preserveAspectRatio="none"
        className="vc-hero-layer absolute inset-x-[-4%] bottom-[8%] h-[34%] w-[108%]"
        style={{ '--depth': '18px' } as CSSProperties}
      >
        <path
          d="M0 260Q120 150 240 210Q330 90 470 190Q560 120 660 180Q780 60 930 170Q1040 110 1140 190Q1260 80 1400 180Q1500 130 1600 200V400H0Z"
          fill={`url(#${uid}-hill1)`}
          opacity="0.55"
        />
      </svg>
      <div className="vc-hero-mist vc-hero-mist-a" />
      <svg
        viewBox="0 0 1600 400"
        preserveAspectRatio="none"
        className="vc-hero-layer absolute inset-x-[-4%] bottom-0 h-[30%] w-[108%]"
        style={{ '--depth': '32px' } as CSSProperties}
      >
        <path
          d="M0 300Q150 200 300 260Q420 170 560 250Q700 190 820 260Q960 160 1100 250Q1250 200 1380 270Q1500 230 1600 280V400H0Z"
          fill={`url(#${uid}-hill2)`}
          opacity="0.85"
        />
      </svg>
      <div className="vc-hero-mist vc-hero-mist-b" />

      <HeroSky />

      {/* A flock of swallows crossing the sky */}
      {FLOCK.map((bird, i) => (
        <div
          key={i}
          className={`vc-hero-bird absolute left-0 ${bird.size}`}
          style={{ top: bird.top, animationDelay: bird.delay, animationDuration: bird.duration }}
        >
          <Swallow uid={uid} />
        </div>
      ))}

      {/* Brush-torn edge into the next section (the night-jade "Cấu tạo" block, .vc-night) */}
      <svg
        viewBox="0 0 1600 60"
        preserveAspectRatio="none"
        className="vc-hero-edge absolute inset-x-0 bottom-0 h-8 w-full sm:h-12"
      >
        <path
          d="M0 40Q80 22 160 34T330 30Q420 44 500 28T690 34Q780 18 870 32T1050 30Q1150 42 1240 26T1420 32Q1510 20 1600 30V60H0Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}
