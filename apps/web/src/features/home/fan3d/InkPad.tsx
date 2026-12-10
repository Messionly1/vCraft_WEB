import { useEffect, useRef, useState } from 'react';
import { playCraftSound } from '../../../shared/lib/fanSound';
import { cn } from '../../../shared/ui';
import { R_INNER } from './geometry';
import {
  BRUSHES,
  INKS,
  brushWidth,
  inkColor,
  onLeaf,
  type BrushId,
  type InkId,
  type Stroke,
} from './craft';

/** Paint strokes onto a canvas laid out like the leaf texture (2:1, pivot at the bottom centre). */
export function renderStrokes(ctx: CanvasRenderingContext2D, strokes: Stroke[]) {
  const { width: w, height: h } = ctx.canvas;
  ctx.save();
  // Only the paper takes ink: clip to the band between the ribs' bare roots and the rim.
  ctx.beginPath();
  ctx.arc(w / 2, h, h, Math.PI, 0);
  ctx.arc(w / 2, h, h * R_INNER, 0, Math.PI, true);
  ctx.closePath();
  ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const stroke of strokes) {
    ctx.strokeStyle = inkColor(stroke.ink);
    ctx.fillStyle = ctx.strokeStyle;
    // Ink soaks into dó paper: a touch of transparency where strokes cross.
    ctx.globalAlpha = stroke.ink === 'nhu' ? 0.95 : 0.88;
    const [first, ...rest] = stroke.points;
    if (!first) continue;
    if (!rest.length) {
      ctx.beginPath();
      ctx.arc(first[0] * w, first[1] * h, (first[2] * h) / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    let prev = first;
    for (const point of rest) {
      ctx.beginPath();
      ctx.lineWidth = ((prev[2] + point[2]) / 2) * h;
      ctx.moveTo(prev[0] * w, prev[1] * h);
      ctx.lineTo(point[0] * w, point[1] * h);
      ctx.stroke();
      prev = point;
    }
  }
  ctx.restore();
}

/** Faint outline of the leaf and its folds, so the visitor sees where the paper is. */
function drawGuide(ctx: CanvasRenderingContext2D, paper: string) {
  const { width: w, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.arc(w / 2, h, h, Math.PI, 0);
  ctx.arc(w / 2, h, h * R_INNER, 0, Math.PI, true);
  ctx.closePath();
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = 'rgba(110,70,34,0.16)';
  ctx.lineWidth = Math.max(1, w / 900);
  for (let j = 1; j < 28; j++) {
    const a = ((-89 + (178 * j) / 28) * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(w / 2 + Math.sin(a) * h * R_INNER, h - Math.cos(a) * h * R_INNER);
    ctx.lineTo(w / 2 + Math.sin(a) * h, h - Math.cos(a) * h);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Brush and ink on the flat fan leaf. Every finished stroke is handed to `onChange`;
 * the studio paints them onto the 3D fan's leaf (same coordinates as the texture).
 */
export function InkPad({
  paper,
  strokes,
  onChange,
}: {
  /** Paper colour of the chosen leaf. */
  paper: string;
  strokes: Stroke[];
  onChange: (strokes: Stroke[]) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ink, setInk] = useState<InkId>('muc');
  const [brush, setBrush] = useState<BrushId>('vua');
  const live = useRef<{ stroke: Stroke; t: number; x: number; y: number } | null>(null);

  // Keep the backing store at device pixels, redraw everything on change.
  const redraw = () => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const w = Math.round(el.clientWidth * Math.min(2, window.devicePixelRatio || 1));
    if (w && el.width !== w) {
      el.width = w;
      el.height = Math.round(w / 2);
    }
    drawGuide(ctx, paper);
    renderStrokes(ctx, live.current ? [...strokes, live.current.stroke] : strokes);
  };

  useEffect(() => {
    redraw();
    const el = canvas.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => redraw());
    observer.observe(el);
    return () => observer.disconnect();
    // redraw reads the latest props itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paper, strokes]);

  const pointAt = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return [(event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height];
  };

  const size = BRUSHES.find((item) => item.id === brush)!.size;

  const down = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointAt(event);
    if (x === undefined || y === undefined || !onLeaf(x, y)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
    const width = brushWidth(size, 0);
    live.current = { stroke: { ink, points: [[x, y, width]] }, t: event.timeStamp, x, y };
    playCraftSound('mau');
    redraw();
  };

  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const current = live.current;
    if (!current) return;
    const [x, y] = pointAt(event);
    if (x === undefined || y === undefined) return;
    // Distance in leaf heights: x spans two of them.
    const dist = Math.hypot((x - current.x) * 2, y - current.y);
    if (dist < 0.002) return;
    const dt = Math.max(1, event.timeStamp - current.t) / 1000;
    const last = current.stroke.points[current.stroke.points.length - 1];
    current.stroke.points.push([x, y, brushWidth(size, dist / dt, last?.[2])]);
    current.t = event.timeStamp;
    current.x = x;
    current.y = y;
    redraw();
  };

  const up = () => {
    const current = live.current;
    if (!current) return;
    live.current = null;
    onChange([...strokes, current.stroke]);
  };

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 text-sm font-semibold">Tự vẽ lên mặt quạt (tùy chọn)</legend>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1.5" role="group" aria-label="Màu mực">
          {INKS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={ink === item.id}
              title={item.label}
              onClick={() => setInk(item.id)}
              className={cn(
                'grid min-h-touch min-w-touch place-items-center rounded-full border-2 motion-safe:transition-colors',
                ink === item.id
                  ? 'border-brand-dark'
                  : 'border-transparent hover:border-paper-edge',
              )}
            >
              <span className="sr-only">{item.label}</span>
              <span
                aria-hidden="true"
                className="h-6 w-6 rounded-full shadow-card"
                style={{ background: item.color }}
              />
            </button>
          ))}
        </div>
        <div className="flex gap-1" role="group" aria-label="Cỡ cọ">
          {BRUSHES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={brush === item.id}
              title={item.label}
              onClick={() => setBrush(item.id)}
              className={cn(
                'grid min-h-touch min-w-touch place-items-center rounded-control border motion-safe:transition-colors',
                brush === item.id
                  ? 'border-brand-dark bg-brand-50'
                  : 'border-paper-edge hover:border-brand',
              )}
            >
              <span className="sr-only">{item.label}</span>
              <span
                aria-hidden="true"
                className="rounded-full bg-ink"
                style={{ width: 4 + item.size * 320, height: 4 + item.size * 320 }}
              />
            </button>
          ))}
        </div>
      </div>
      <canvas
        ref={canvas}
        role="img"
        aria-label={
          strokes.length
            ? `Mặt quạt trải phẳng, đã có ${strokes.length} nét vẽ tay`
            : 'Mặt quạt trải phẳng để vẽ bằng chuột, bút hoặc ngón tay'
        }
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className="aspect-[2/1] w-full cursor-crosshair touch-none rounded-t-full"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!strokes.length}
          onClick={() => onChange(strokes.slice(0, -1))}
          className="min-h-touch rounded-control border border-paper-edge px-3 text-sm font-medium hover:border-brand disabled:opacity-50"
        >
          Hoàn tác nét cuối
        </button>
        <button
          type="button"
          disabled={!strokes.length}
          onClick={() => onChange([])}
          className="min-h-touch rounded-control border border-paper-edge px-3 text-sm font-medium hover:border-brand disabled:opacity-50"
        >
          Xóa nét vẽ
        </button>
        <span className="text-sm text-ink-muted">
          Vẽ nhanh nét thanh, chậm tay nét đậm. Nét vẽ hiện ngay trên quạt 3D.
        </span>
      </div>
    </fieldset>
  );
}
