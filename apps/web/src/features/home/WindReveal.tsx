import { useEffect, useRef, useState, type ReactNode } from 'react';
import { playWindGust } from '../../shared/lib/fanSound';
import { cn } from '../../shared/ui';
import { CLEAR_AT, clearedShare, gustRadius, gustStrength, sketchSteps } from './windPaper';

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  turn: number;
  size: number;
  life: number;
}

/**
 * A photo hidden under a pen sketch of itself on draft paper. Wind from a fast pointer
 * (mouse swing or horizontal swipe) blows the paper away; "Quạt một cái" does it for keyboard users.
 * The photo underneath keeps its alt text; the overlay is decoration only.
 */
/** Fallback when fetch or createImageBitmap is not available. */
function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

export function WindReveal({ src, children }: { src: string; children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLCanvasElement>(null);
  const fx = useRef<HTMLCanvasElement>(null);
  const flakes = useRef<Flake[]>([]);
  const last = useRef<{ x: number; y: number; t: number } | null>(null);
  const gusts = useRef(0);
  const frame = useRef(0);
  const [state, setState] = useState<'loading' | 'covered' | 'blowing' | 'clear'>('loading');
  const [round, setRound] = useState(0);

  // Draw the sketch once the photo is close to the screen.
  useEffect(() => {
    const el = paper.current;
    const box = wrap.current;
    if (!el || !box) return;
    let cancelled = false;
    const draw = async () => {
      // Fetch the photo as a blob and decode it with createImageBitmap: the browser decodes a blob
      // off the main thread (an <img> source is decoded on it, ~0.15 s at 4× CPU).
      const image: ImageBitmap | HTMLImageElement | null = await fetch(src)
        .then((response) => response.blob())
        .then((blob) => createImageBitmap(blob))
        .catch(() => loadImage(src));
      if (cancelled || !image) return;
      const naturalWidth = image.width;
      const naturalHeight = image.height;
      const ratio = Math.min(1.5, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(Math.min(1200, box.clientWidth * ratio)));
      const h = Math.max(1, Math.round((w * box.clientHeight) / Math.max(1, box.clientWidth)));
      el.width = w;
      el.height = h;
      const ctx = el.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      // object-cover crop, as the photo is shown.
      const scale = Math.max(w / naturalWidth, h / naturalHeight);
      const dw = naturalWidth * scale;
      const dh = naturalHeight * scale;
      ctx.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
      if (image instanceof ImageBitmap) image.close();
      const pixels = ctx.getImageData(0, 0, w, h);
      // Sketch in ~8 ms slices, giving the page back between them, so scrolling never stalls.
      const steps = sketchSteps(pixels.data, w, h);
      const pump = () => {
        if (cancelled) return;
        const until = performance.now() + 8;
        while (performance.now() < until) {
          if (steps.next().done) {
            finish(ctx, pixels, w, h);
            return;
          }
        }
        setTimeout(pump, 0);
      };
      pump();
    };
    const finish = (ctx: CanvasRenderingContext2D, pixels: ImageData, w: number, h: number) => {
      ctx.putImageData(pixels, 0, 0);
      // Pencilled note on a strip of paper, and the red "nháp" seal, as on a craftsman's draft.
      const size = Math.round(h / 18);
      ctx.font = `italic ${size}px Lora, Georgia, serif`;
      const note = 'Bản nháp · sân phơi quạt Chàng Sơn';
      const noteW = ctx.measureText(note).width;
      ctx.fillStyle = 'rgba(247,241,227,0.92)';
      ctx.fillRect(w * 0.03, h * 0.93 - size * 1.15, noteW + size, size * 1.6);
      ctx.fillStyle = 'rgba(43,33,24,0.85)';
      ctx.fillText(note, w * 0.03 + size / 2, h * 0.93);
      const seal = h * 0.1;
      const sx = w * 0.97 - seal;
      const sy = h * 0.05;
      ctx.fillStyle = 'rgba(179,38,30,0.88)';
      ctx.fillRect(sx, sy, seal, seal);
      ctx.fillStyle = '#F7F1E3';
      ctx.font = `600 ${Math.round(seal * 0.3)}px Lora, Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NHÁP', sx + seal / 2, sy + seal / 2);
      ctx.textAlign = 'start';
      ctx.textBaseline = 'alphabetic';
      setState('covered');
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          observer.disconnect();
          void draw();
        }
      },
      // Start early: the sketch takes a few slices, and should be ready before it is seen.
      { rootMargin: '900px' },
    );
    observer.observe(box);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [src, round]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  /** Paper flakes drifting off with the wind. */
  const animate = () => {
    const canvas = fx.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    if (canvas.width !== canvas.clientWidth) {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    flakes.current = flakes.current.filter((f) => (f.life -= 0.016) > 0);
    for (const f of flakes.current) {
      f.x += f.vx;
      f.y += f.vy;
      f.vy += 0.04;
      f.vx *= 0.985;
      f.turn += f.spin;
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 1.5);
      ctx.translate(f.x, f.y);
      ctx.rotate(f.turn);
      ctx.fillStyle = '#EFE4C8';
      ctx.strokeStyle = 'rgba(107,94,80,0.5)';
      ctx.fillRect(-f.size / 2, -f.size / 3, f.size, (f.size * 2) / 3);
      ctx.strokeRect(-f.size / 2, -f.size / 3, f.size, (f.size * 2) / 3);
      ctx.restore();
    }
    frame.current = flakes.current.length ? requestAnimationFrame(animate) : 0;
  };

  const blow = (x: number, y: number, dx: number, dy: number, strength: number) => {
    const el = paper.current;
    const ctx = el?.getContext('2d', { willReadFrequently: true });
    if (!el || !ctx || !el.clientWidth) return;
    const k = el.width / el.clientWidth;
    const radius = gustRadius(strength) * k;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    // A gust is longer than it is wide: puff along the path of the pointer.
    const steps = 5;
    for (let s = 0; s <= steps; s++) {
      const px = (x - (dx * s) / steps) * k;
      const py = (y - (dy * s) / steps) * k;
      const g = ctx.createRadialGradient(px, py, 0, px, py, radius);
      g.addColorStop(0, `rgba(0,0,0,${0.35 + strength * 0.5})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
    }
    ctx.restore();
    playWindGust(strength);
    if (!reducedMotion()) {
      const norm = Math.hypot(dx, dy) || 1;
      for (let i = 0; i < 2 + Math.round(strength * 5); i++) {
        flakes.current.push({
          x: x + (Math.random() - 0.5) * 30,
          y: y + (Math.random() - 0.5) * 30,
          vx: (dx / norm) * (3 + Math.random() * 6 * (0.5 + strength)),
          vy: (dy / norm) * 3 - 1.5 - Math.random() * 2,
          spin: (Math.random() - 0.5) * 0.3,
          turn: Math.random() * Math.PI,
          size: 5 + Math.random() * 9,
          life: 0.8 + Math.random() * 0.6,
        });
      }
      if (!frame.current) frame.current = requestAnimationFrame(animate);
    }
    // Check how much is gone every few gusts; past the mark the rest blows off.
    if (++gusts.current % 6 === 0) {
      const share = clearedShare(ctx.getImageData(0, 0, el.width, el.height).data);
      if (share >= CLEAR_AT) setState('clear');
    }
  };

  const onMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (state !== 'covered' && state !== 'blowing') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const prev = last.current;
    last.current = { x, y, t: event.timeStamp };
    if (!prev) return;
    const dx = x - prev.x;
    const dy = y - prev.y;
    const speed = Math.hypot(dx, dy) / Math.max(1, event.timeStamp - prev.t);
    const strength = gustStrength(speed);
    if (strength <= 0) return;
    if (state === 'covered') setState('blowing');
    blow(x, y, dx, dy, strength);
  };

  /** One sweep of a fan across the photo, for keyboard and for anyone who prefers a button. */
  const fanOnce = () => {
    const el = paper.current;
    if (!el || state === 'clear' || state === 'loading') return;
    if (reducedMotion()) {
      setState('clear');
      return;
    }
    setState('blowing');
    const w = el.clientWidth;
    const h = el.clientHeight;
    let step = 0;
    const tick = () => {
      step++;
      const x = (w * step) / 14;
      for (const row of [0.2, 0.5, 0.8]) blow(x, h * row + Math.sin(step) * 20, w / 14, -4, 1);
      if (step < 15) window.setTimeout(tick, 45);
      else setState('clear');
    };
    tick();
  };

  return (
    <div className="grid gap-3">
      <div
        ref={wrap}
        onPointerMove={onMove}
        onPointerLeave={() => (last.current = null)}
        className="relative touch-pan-y overflow-hidden rounded-card"
      >
        {children}
        <canvas
          ref={paper}
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 h-full w-full motion-safe:transition-opacity motion-safe:duration-700',
            state === 'loading' && 'opacity-0',
            state === 'clear' && 'opacity-0',
          )}
        />
        <canvas
          ref={fx}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
        {state === 'covered' && (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-pill bg-ink/80 px-4 py-1.5 text-sm text-paper-light shadow-raised"
          >
            Quạt mạnh tay qua ảnh để thổi bay lớp giấy nháp
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {state === 'clear' ? (
          <button
            type="button"
            onClick={() => {
              cancelAnimationFrame(frame.current);
              frame.current = 0;
              flakes.current = [];
              gusts.current = 0;
              setState('loading');
              setRound((n) => n + 1);
            }}
            className="min-h-touch rounded-control border border-paper-edge px-3 font-medium hover:border-brand"
          >
            Phủ lại giấy nháp
          </button>
        ) : (
          <button
            type="button"
            disabled={state === 'loading'}
            onClick={fanOnce}
            className="min-h-touch rounded-control border border-paper-edge px-3 font-medium hover:border-brand disabled:opacity-50"
          >
            Quạt một cái
          </button>
        )}
        <span className="text-ink-muted" role="status">
          {state === 'clear'
            ? 'Lớp giấy nháp đã bay đi: đây là sân phơi quạt hôm nay.'
            : 'Rê chuột thật nhanh hoặc vuốt ngang qua ảnh: gió từ tay bạn thổi bay bản nháp.'}
        </span>
      </div>
    </div>
  );
}
