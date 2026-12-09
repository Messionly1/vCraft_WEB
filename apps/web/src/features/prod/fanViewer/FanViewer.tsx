// Quạt xem 3D (CSS 3D, không thư viện): kéo để xoay, thanh độ xòe, tách lớp, hướng sáng,
// góc nhìn dựng sẵn. Mỗi lớp nối với công đoạn tương ứng trong nhật ký lô gần nhất.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { formatCalendarDate } from '../../../shared/lib/format';
import { ImageFrame, cn } from '../../../shared/ui';
import { getBatchTrace } from '../../qr/api';
import { BackPoem, Leaf, Painting, Ribs, Rivet, VIEW_BOX } from './FanParts';
import {
  PRESETS,
  SPREAD_MAX,
  SPREAD_MIN,
  clamp,
  fanLayers,
  layerGap,
  layerOfStage,
  type LayerId,
  type PresetId,
  type View,
} from './model';

type Milestone = Schemas['Milestone'];
const OVERVIEW: View = { rx: 12, ry: 0, zoom: 1, x: 0, y: 0 };

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Milestones of the newest lot, grouped by the layer they built. */
function useLayerMilestones(code: string | undefined) {
  const [byLayer, setByLayer] = useState<Partial<Record<LayerId, Milestone[]>>>({});
  useEffect(() => {
    if (!code) return;
    const controller = new AbortController();
    getBatchTrace(code, controller.signal)
      .then((trace) => {
        const groups: Partial<Record<LayerId, Milestone[]>> = {};
        for (const milestone of trace.milestones) {
          const layer = layerOfStage(milestone.stageName);
          if (layer) (groups[layer] ??= []).push(milestone);
        }
        setByLayer(groups);
      })
      // The viewer still works without the log; the layer notes stand in for it.
      .catch(() => undefined);
    return () => controller.abort();
  }, [code]);
  return byLayer;
}

function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  display: string;
}) {
  return (
    <label className="grid min-w-0 gap-1 text-sm">
      <span className="flex justify-between gap-2">
        <span className="font-medium">{label}</span>
        <span className="text-ink-muted tabular-nums">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="min-h-touch w-full accent-brand"
      />
    </label>
  );
}

const chip = (active: boolean) =>
  cn(
    'min-h-touch rounded-control border px-3 text-sm font-medium motion-safe:transition-colors motion-safe:duration-fast',
    active
      ? 'border-brand-dark bg-brand-dark text-paper-light'
      : 'border-paper-edge bg-paper-light hover:border-brand hover:bg-brand-50',
  );

export function FanViewer({
  material,
  batchCode,
}: {
  material?: string | null;
  /** Newest lot of the product: its log feeds the layer cards. */
  batchCode?: string;
}) {
  const layers = useMemo(() => fanLayers(material), [material]);
  const silk = /lụa/i.test(material ?? '');
  const milestones = useLayerMilestones(batchCode);

  const [spread, setSpread] = useState(150);
  const [explode, setExplode] = useState(0);
  const [light, setLight] = useState(-30);
  const [backlit, setBacklit] = useState(false);
  const [preset, setPreset] = useState<PresetId>('overview');
  const [camera, setCamera] = useState<View>(OVERVIEW);
  const [selected, setSelected] = useState<LayerId>('ribs');
  const [hovered, setHovered] = useState<LayerId | null>(null);
  const [spin, setSpin] = useState(() => !reducedMotion());

  const stage = useRef<HTMLDivElement>(null);
  const rig = useRef<HTMLDivElement>(null);
  const rot = useRef({ rx: camera.rx, ry: camera.ry });
  const drag = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);

  const setRotation = useCallback((rx: number, ry: number, animate: boolean) => {
    rot.current = { rx, ry };
    const el = rig.current;
    if (!el) return;
    el.style.transition =
      animate && !reducedMotion() ? 'transform 700ms cubic-bezier(.2,.8,.2,1)' : 'none';
    el.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  }, []);

  useEffect(() => setRotation(rot.current.rx, rot.current.ry, false), [setRotation]);

  // Gentle sway around the current angle while nobody touches the fan; paused off screen.
  useEffect(() => {
    if (!spin) return;
    let frame = 0;
    let visible = true;
    const base = { ...rot.current };
    const started = performance.now();
    const observer = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
    });
    if (stage.current) observer.observe(stage.current);
    const tick = (now: number) => {
      if (visible) {
        const t = (now - started) / 1000;
        setRotation(base.rx, base.ry + 26 * Math.sin(t * 0.55), false);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [spin, setRotation]);

  const applyPreset = (id: PresetId) => {
    const next = PRESETS.find((item) => item.id === id) ?? { view: OVERVIEW, explode: 0 };
    setSpin(false);
    setPreset(id);
    setCamera(next.view);
    setExplode(next.explode);
    if (id === 'ribs') setSelected('ribs');
    if (id === 'rivet') setSelected('rivet');
    if (id === 'art') setSelected('art');
    setRotation(next.view.rx, next.view.ry, true);
  };

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0) return;
    setSpin(false);
    drag.current = { x: event.clientX, y: event.clientY, ...rot.current };
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const start = drag.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    // On touch only the horizontal drag turns the fan; vertical moves scroll the page.
    const dy = event.pointerType === 'touch' ? 0 : event.clientY - start.y;
    // Capture only once it is a real drag, so a plain click still reaches the layer under it.
    const target = event.currentTarget as HTMLElement;
    if (Math.hypot(dx, dy) > 4 && !target.hasPointerCapture(event.pointerId)) {
      target.setPointerCapture(event.pointerId);
    }
    setRotation(clamp(start.rx - dy * 0.35, -70, 70), start.ry + dx * 0.45, false);
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = event.shiftKey ? 30 : 10;
    const { rx, ry } = rot.current;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [rx, ry - step],
      ArrowRight: [rx, ry + step],
      ArrowUp: [clamp(rx + step, -70, 70), ry],
      ArrowDown: [clamp(rx - step, -70, 70), ry],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setSpin(false);
    setRotation(move[0], move[1], true);
  };

  const gap = layerGap(explode);
  const focus = hovered ?? selected;
  const layer = layers.find((item) => item.id === focus) ?? layers[0]!;
  const logs = milestones[layer.id] ?? [];
  const depthOf = (id: LayerId) => layers.find((item) => item.id === id)?.depth ?? 0;

  const plane = (id: LayerId | 'back' | 'rivet-back', depth: number): CSSProperties => {
    const owner: LayerId = id === 'back' ? 'leaf' : id === 'rivet-back' ? 'rivet' : id;
    const dim = explode > 0.05 && owner !== focus;
    return {
      // The rivet has one copy per side; each shows only from its own side.
      transform: `translateZ(${depth * gap}px)${id === 'rivet-back' ? ' rotateY(180deg)' : ''}`,
      backfaceVisibility: owner === 'rivet' ? 'hidden' : undefined,
      opacity: dim ? 0.35 : 1,
      filter:
        owner === focus && explode > 0.05 ? 'drop-shadow(0 0 6px rgba(179,38,30,.55))' : undefined,
      transition: reducedMotion() ? undefined : 'transform 450ms ease, opacity 300ms ease',
    };
  };
  const hoverProps = (id: LayerId) => ({
    style: { pointerEvents: 'visiblePainted' as const, cursor: 'pointer' },
    onPointerEnter: () => setHovered(id),
    onPointerLeave: () => setHovered(null),
    onClick: () => setSelected(id),
  });

  const svgClass = 'absolute inset-0 h-full w-full overflow-visible';

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="grid min-w-0 content-start gap-3">
        <div
          ref={stage}
          role="group"
          aria-roledescription="mô hình 3D"
          aria-label="Mô hình cấu tạo quạt. Kéo hoặc dùng phím mũi tên để xoay."
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
          className="relative cursor-grab touch-pan-y select-none overflow-hidden rounded-card border border-paper-edge bg-gradient-to-b from-paper-light to-paper-dark outline-none focus-visible:ring-2 focus-visible:ring-brand active:cursor-grabbing"
          style={{ aspectRatio: '452 / 300' }}
        >
          {backlit && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(60% 70% at 50% 62%, rgba(255,214,140,.85), rgba(255,214,140,0) 70%)',
              }}
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              perspective: '1100px',
              transform: `scale(${camera.zoom}) translate(${camera.x}%, ${camera.y}%)`,
              transition: reducedMotion() ? undefined : 'transform 700ms cubic-bezier(.2,.8,.2,1)',
            }}
          >
            <div
              ref={rig}
              className="absolute inset-x-0 top-[6%] bottom-[6%]"
              style={{ transformStyle: 'preserve-3d', transformOrigin: '50% 62%' }}
            >
              <div className="pointer-events-none absolute inset-0" style={plane('back', -2)}>
                <svg viewBox={VIEW_BOX} className={svgClass} aria-hidden="true">
                  <BackPoem spread={spread} />
                </svg>
              </div>
              <div
                className="pointer-events-none absolute inset-0"
                style={plane('rivet-back', -2.4)}
              >
                <svg viewBox={VIEW_BOX} className={svgClass} aria-hidden="true">
                  <Rivet />
                </svg>
              </div>
              <div
                className="pointer-events-none absolute inset-0"
                style={plane('ribs', depthOf('ribs'))}
              >
                <svg viewBox={VIEW_BOX} className={svgClass} aria-hidden="true">
                  <g {...hoverProps('ribs')}>
                    <Ribs spread={spread} />
                  </g>
                </svg>
              </div>
              <div
                className="pointer-events-none absolute inset-0"
                style={plane('leaf', depthOf('leaf'))}
              >
                <svg viewBox={VIEW_BOX} className={svgClass} aria-hidden="true">
                  <g {...hoverProps('leaf')}>
                    <Leaf spread={spread} light={light} backlit={backlit} silk={silk} />
                  </g>
                </svg>
              </div>
              <div
                className="pointer-events-none absolute inset-0"
                style={plane('art', depthOf('art'))}
              >
                <svg viewBox={VIEW_BOX} className={svgClass} aria-hidden="true">
                  <g {...hoverProps('art')}>
                    <Painting spread={spread} />
                  </g>
                </svg>
              </div>
              <div
                className="pointer-events-none absolute inset-0"
                style={plane('rivet', depthOf('rivet'))}
              >
                <svg viewBox={VIEW_BOX} className={svgClass} aria-hidden="true">
                  <g {...hoverProps('rivet')}>
                    <Rivet />
                  </g>
                </svg>
              </div>
            </div>
          </div>
          <p className="pointer-events-none absolute bottom-2 left-3 text-xs text-ink-muted">
            Kéo để xoay · phím mũi tên
          </p>
        </div>

        {/* Controls sit under the stage so they never cover the fan. */}
        <div className="grid gap-3 rounded-card border border-paper-edge bg-paper-light p-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Góc nhìn">
            <span className="text-sm font-medium text-ink-muted">Góc nhìn</span>
            {PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={preset === item.id}
                onClick={() => applyPreset(item.id)}
                className={chip(preset === item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Slider
              label="Độ xòe"
              value={spread}
              min={SPREAD_MIN}
              max={SPREAD_MAX}
              onChange={setSpread}
              display={`${spread}°`}
            />
            <Slider
              label="Tách lớp"
              value={Math.round(explode * 100)}
              min={0}
              max={100}
              onChange={(value) => setExplode(value / 100)}
              display={explode < 0.05 ? 'Liền' : `${Math.round(explode * 100)}%`}
            />
            <Slider
              label="Hướng sáng"
              value={light}
              min={-90}
              max={90}
              onChange={setLight}
              display={light < -20 ? 'Trái' : light > 20 ? 'Phải' : 'Giữa'}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={backlit}
              onClick={() => setBacklit((value) => !value)}
              className={chip(backlit)}
            >
              Soi đèn sau quạt
            </button>
            <button
              type="button"
              aria-pressed={spin}
              onClick={() => setSpin((value) => !value)}
              className={chip(spin)}
            >
              Tự xoay: {spin ? 'bật' : 'tắt'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid min-w-0 content-start gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Lớp cấu tạo">
          {layers.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected === item.id}
              onClick={() => {
                setSelected(item.id);
                if (explode < 0.3) setExplode(0.5);
              }}
              className={chip(focus === item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <section
          aria-live="polite"
          className="grid gap-3 rounded-card border border-paper-edge bg-paper-light p-4"
        >
          <h3 className="font-display text-xl font-semibold text-brand-dark">{layer.label}</h3>
          {logs.length === 0 ? (
            <p className="text-ink-muted">{layer.note}</p>
          ) : (
            <ul className="grid gap-3">
              {logs.slice(0, 2).map((log) => (
                <li key={log.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3">
                  <ImageFrame
                    image={log.images[0]}
                    variant="thumb"
                    alt=""
                    ratio="1/1"
                    className="rounded-control"
                  />
                  <div className="min-w-0 break-words">
                    <p className="font-medium">{log.stageName}</p>
                    <p className="text-sm text-ink-muted">
                      {formatCalendarDate(log.performedDate)}
                    </p>
                    <p className="mt-1 line-clamp-3 text-sm">{log.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {batchCode && (
            <Link
              to={`/lo/${encodeURIComponent(batchCode)}`}
              className="inline-flex min-h-touch items-center text-sm font-medium text-brand underline hover:text-brand-dark"
            >
              {logs.length ? 'Xem cả nhật ký lô ' : 'Xem nhật ký sản xuất lô '}
              {batchCode}
            </Link>
          )}
        </section>
        <p className="text-sm text-ink-muted">
          Mô hình minh họa cấu tạo chung của quạt Chàng Sơn; ảnh thật của sản phẩm nằm ở phần trên.
        </p>
      </div>
    </div>
  );
}
