// Phần tương tác của khối quạt 3D (chunk tải chậm, kéo theo three.js). FanShowcase dựng khung ngoài.
// Hai chế độ: tìm hiểu cấu tạo (các lớp) và tự thiết kế quạt rồi gửi yêu cầu báo giá.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../shared/auth/AuthProvider';
import { Button, cn } from '../../../shared/ui';
import { canRequestQuoteFromProduct } from '../../prod/productQuoteAction';
import {
  DEFAULT_DESIGN,
  PAPERS,
  PATTERNS,
  TASSELS,
  TITLE_MAX,
  designSummary,
  paperOf,
  type FanDesign,
} from './design';
import { saveDraft } from '../../../shared/lib/designDraft';
import { playCraftSound } from '../../../shared/lib/fanSound';
import { FanScene } from './FanScene';
import {
  LAYERS,
  LAYER_SOUND,
  PRESETS,
  SPREAD_MAX,
  SPREAD_MIN,
  SPREAD_OPEN,
  type LayerId,
  type PresetId,
} from './layers';
import { fontsReady, makeCanvas } from './textures';
import { craftHours, formatHours, totalHours, type Stroke } from './craft';
import { InkPad, renderStrokes } from './InkPad';
import './lampRoom.css';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

type OrientationPermission = { requestPermission?: () => Promise<'granted' | 'denied'> };

/** Phones and tablets with a gyroscope; desktops get no tilt button. */
const canTilt = () =>
  typeof window !== 'undefined' &&
  'DeviceOrientationEvent' in window &&
  window.matchMedia?.('(pointer: coarse)').matches;

function Slider({
  label,
  value,
  min,
  max,
  onChange,
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  display: string;
}) {
  return (
    <label className="grid min-w-0 gap-1 text-sm">
      <span className="flex justify-between gap-2">
        <span className="font-medium text-paper-light">{label}</span>
        <span className="tabular-nums text-brand-200">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="min-h-touch w-full accent-brand-300"
      />
    </label>
  );
}

const chip = (active: boolean, dark = false) =>
  cn(
    'min-h-touch rounded-control border px-3 text-sm font-medium motion-safe:transition-colors motion-safe:duration-fast',
    dark
      ? active
        ? 'border-brand-300 bg-brand-300 text-ink'
        : 'border-paper-light/25 text-paper-light hover:border-brand-300'
      : active
        ? 'border-brand-dark bg-brand-dark text-paper-light'
        : 'border-paper-edge bg-paper-light hover:border-brand hover:bg-brand-50',
  );

function Swatch({
  colour,
  label,
  active,
  onClick,
}: {
  colour: string;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'flex min-h-touch items-center gap-2 rounded-control border px-2.5 text-sm',
        active ? 'border-brand-dark bg-brand-50 font-medium' : 'border-paper-edge bg-paper-light',
      )}
    >
      <span
        aria-hidden="true"
        className="h-5 w-5 rounded-full border border-ink/20"
        style={{ background: colour }}
      />
      {label}
    </button>
  );
}

function DesignPanel({
  design,
  onChange,
  onRequest,
  sceneReady,
  saveFailed,
  strokes,
  onStrokes,
}: {
  strokes: Stroke[];
  onStrokes: (strokes: Stroke[]) => void;
  design: FanDesign;
  onChange: (design: FanDesign) => void;
  onRequest: () => void;
  /** False when WebGL failed or the scene is not up yet: there is no picture to send. */
  sceneReady: boolean;
  saveFailed: boolean;
}) {
  const { status, user } = useAuth();
  const allowed = canRequestQuoteFromProduct(status, user?.role ?? null);
  const [text, setText] = useState(design.text);
  // Repaint the rim words once typing pauses.
  useEffect(() => {
    if (text === design.text) return;
    const id = window.setTimeout(() => onChange({ ...design, text }), 250);
    return () => window.clearTimeout(id);
  }, [text, design, onChange]);

  return (
    <div className="grid gap-4 rounded-card border border-paper-edge bg-paper-light p-5 shadow-card">
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-semibold">Mẫu tranh</legend>
        <div className="flex flex-wrap gap-2">
          {PATTERNS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={design.pattern === item.id}
              onClick={() => onChange({ ...design, pattern: item.id })}
              className={chip(design.pattern === item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-semibold">Mặt quạt</legend>
        <div className="flex flex-wrap gap-2">
          {PAPERS.map((item) => (
            <Swatch
              key={item.id}
              colour={item.base}
              label={item.label}
              active={design.paper === item.id}
              onClick={() => onChange({ ...design, paper: item.id })}
            />
          ))}
        </div>
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-semibold">Tua</legend>
        <div className="flex flex-wrap gap-2">
          {TASSELS.map((item) => (
            <Swatch
              key={item.id}
              colour={item.color}
              label={item.label}
              active={design.tassel === item.id}
              onClick={() => onChange({ ...design, tassel: item.id })}
            />
          ))}
        </div>
      </fieldset>
      <label className="grid gap-1 text-sm">
        <span className="font-semibold">Dòng chữ trên quạt</span>
        <input
          value={text}
          maxLength={TITLE_MAX}
          placeholder="Ví dụ: Công ty An Phát · Xuân 2027"
          onChange={(event) => setText(event.target.value)}
          className="min-h-touch rounded-control border border-paper-edge bg-paper-light px-3 text-base focus:border-brand-dark focus:shadow-focus focus:outline-none"
        />
        <span className="text-ink-muted">
          Để trống thì quạt in "Làng quạt Chàng Sơn". Tối đa {TITLE_MAX} ký tự.
        </span>
      </label>
      <InkPad paper={paperOf(design.paper).base} strokes={strokes} onChange={onStrokes} />
      <HoursEstimate design={design} inked={strokes.length > 0} />
      {allowed ? (
        <div className="grid gap-1">
          <Button
            type="button"
            onClick={onRequest}
            disabled={!sceneReady}
            className="justify-self-start"
          >
            Yêu cầu báo giá theo mẫu này
          </Button>
          <p className="text-sm text-ink-muted" role={saveFailed ? 'alert' : undefined}>
            {saveFailed
              ? 'Trình duyệt không lưu được mẫu (bộ nhớ phiên đầy hoặc bị chặn). Bạn vẫn có thể tạo yêu cầu và tự mô tả mẫu.'
              : sceneReady
                ? 'Ảnh mẫu và mô tả được điền sẵn vào form. Cần tài khoản người mua sỉ.'
                : 'Cần mô hình 3D hiển thị được để chụp ảnh mẫu.'}
          </p>
        </div>
      ) : (
        status !== 'loading' && (
          <p className="text-sm text-ink-muted">
            Chỉ tài khoản người mua sỉ mới gửi được yêu cầu báo giá.
          </p>
        )
      )}
    </div>
  );
}

/** Hand-work hours for one fan of the chosen design, layer by layer. */
function HoursEstimate({ design, inked }: { design: FanDesign; inked: boolean }) {
  const lines = craftHours(design, inked);
  return (
    <details className="group rounded-card border border-paper-edge bg-paper p-4">
      <summary className="flex min-h-touch cursor-pointer list-none items-center justify-between gap-3">
        <span>
          <span className="block text-sm font-semibold">Công làm tay ước tính</span>
          <span className="text-sm text-ink-muted">
            Cho một chiếc, chưa tính 2–3 ngày phơi nắng
          </span>
        </span>
        <span
          className="shrink-0 whitespace-nowrap font-display text-2xl font-semibold text-cham sm:text-3xl"
          aria-live="polite"
        >
          ~{formatHours(totalHours(lines))} giờ
        </span>
      </summary>
      <ul className="mt-3 grid gap-1 border-t border-paper-edge pt-3 text-sm">
        {lines.map((line) => (
          <li key={line.label} className="flex justify-between gap-3">
            <span>{line.label}</span>
            <span className="tabular-nums text-ink-muted">{formatHours(line.hours)} giờ</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-ink-muted">
        Số minh họa cho cách làm thủ công hoàn toàn, chưa đo ở xưởng; khi đặt sỉ, xưởng chia công cho
        nhiều thợ và báo thời gian giao trong báo giá.
      </p>
    </details>
  );
}

export default function FanStudio() {
  const navigate = useNavigate();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<FanScene>();
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<'learn' | 'design'>('learn');
  const [design, setDesign] = useState<FanDesign>(DEFAULT_DESIGN);
  const [spread, setSpread] = useState(SPREAD_OPEN);
  const [explode, setExplode] = useState(0);
  const [light, setLight] = useState(-35);
  const [backlit, setBacklit] = useState(false);
  const [spin, setSpin] = useState(() => !reducedMotion());
  const [tilt, setTilt] = useState(false);
  const [preset, setPreset] = useState<PresetId>('overview');
  const [selected, setSelected] = useState<LayerId>('ribs');
  const [hovered, setHovered] = useState<LayerId | null>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let disposed = false;
    let observer: IntersectionObserver | undefined;
    // Build the scene when the browser is idle, not in the middle of the page's first paint.
    const idle = () =>
      new Promise<void>((resolve) =>
        typeof window.requestIdleCallback === 'function'
          ? window.requestIdleCallback(() => resolve(), { timeout: 1200 })
          : setTimeout(resolve, 200),
      );
    void Promise.all([fontsReady(), idle()]).then(() => {
      if (disposed) return;
      try {
        const reduced = reducedMotion();
        const s = new FanScene(
          el,
          {
            onHover: setHovered,
            onSelect: (id) => {
              setSelected(id);
              playCraftSound(LAYER_SOUND[id]);
            },
            onGrab: () => setSpin(false),
          },
          reduced,
        );
        scene.current = s;
        s.goTo(PRESETS[0]!.pose, false);
        s.setAutoRotate(!reduced);
        // The first time it comes into view the fan opens, then the ink runs in stroke by stroke.
        s.setSpread(SPREAD_MIN, false);
        let opened = false;
        observer = new IntersectionObserver(([entry]) => {
          const visible = !!entry?.isIntersecting;
          s.setRunning(visible);
          if (visible && !opened) {
            opened = true;
            s.setSpread(SPREAD_OPEN, true);
            s.reveal(2600, 900);
            window.setTimeout(() => s.armBirds(), 1800);
          }
        });
        observer.observe(el);
        setReady(true);
      } catch {
        setFailed(true);
      }
    });
    return () => {
      disposed = true;
      observer?.disconnect();
      scene.current?.dispose();
      scene.current = undefined;
    };
  }, []);

  useEffect(() => scene.current?.setAutoRotate(spin), [spin, ready]);
  useEffect(() => scene.current?.setLight(light), [light, ready]);
  useEffect(() => scene.current?.setBacklit(backlit), [backlit, ready]);
  useEffect(
    () => scene.current?.setSelected(mode === 'learn' ? selected : null),
    [selected, mode, ready],
  );

  // Gyroscope: tilt the phone to turn the fan.
  useEffect(() => {
    if (!tilt) return;
    const onTurn = (event: DeviceOrientationEvent) =>
      scene.current?.setTilt(event.beta, event.gamma);
    window.addEventListener('deviceorientation', onTurn);
    return () => {
      window.removeEventListener('deviceorientation', onTurn);
      scene.current?.setTilt(null, null);
    };
  }, [tilt]);

  const toggleTilt = async () => {
    if (tilt) {
      setTilt(false);
      return;
    }
    // iOS asks the visitor first, and only from a tap.
    const request = (window.DeviceOrientationEvent as unknown as OrientationPermission)
      .requestPermission;
    if (request && (await request().catch(() => 'denied')) !== 'granted') return;
    setSpin(false);
    setTilt(true);
  };

  const changeDesign = (next: FanDesign) => {
    // A new picture is painted again stroke by stroke; paper, tassel and words switch at once.
    const repaint = next.pattern !== design.pattern;
    setDesign(next);
    scene.current?.setDesign(next, repaint);
  };

  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const inkCanvas = useRef<HTMLCanvasElement>();
  useEffect(() => {
    const s = scene.current;
    if (!s) return;
    if (!strokes.length) {
      s.setInk(null);
      return;
    }
    inkCanvas.current ??= makeCanvas();
    const ctx = inkCanvas.current.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, inkCanvas.current.width, inkCanvas.current.height);
    renderStrokes(ctx, strokes);
    s.setInk(inkCanvas.current);
  }, [strokes, ready]);

  const [saveFailed, setSaveFailed] = useState(false);
  const requestQuote = () => {
    const s = scene.current;
    if (!s || failed) return;
    if (!saveDraft({ summary: designSummary(design, strokes.length > 0), image: s.snapshot() })) {
      setSaveFailed(true);
      return;
    }
    navigate('/mua-si/yeu-cau/moi?mau=thiet-ke');
  };

  const choosePreset = (id: PresetId) => {
    const p = PRESETS.find((item) => item.id === id);
    if (!p) return;
    setPreset(id);
    setSpin(false);
    setExplode(p.explode);
    scene.current?.setExplode(p.explode);
    scene.current?.goTo(p.pose);
    if (id === 'ribs' || id === 'rivet' || id === 'art') setSelected(id);
    if (id === 'back') setSelected('leaf');
  };

  const focus = hovered ?? selected;
  const layer = LAYERS.find((item) => item.id === focus) ?? LAYERS[0]!;

  return (
    <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
      <div className="order-2 grid min-w-0 content-start gap-4 lg:order-1">
        <div
          role="tablist"
          aria-label="Chế độ"
          className="grid grid-cols-2 rounded-control border border-paper-edge bg-paper-dark p-1"
        >
          {(
            [
              ['learn', 'Tìm hiểu cấu tạo'],
              ['design', 'Thiết kế quạt của bạn'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={mode === id}
              onClick={() => setMode(id)}
              className={cn(
                'min-h-touch rounded-control px-3 text-sm font-semibold motion-safe:transition-colors',
                mode === id ? 'bg-paper-light text-brand-dark shadow-card' : 'text-ink-muted',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === 'learn' ? (
          <>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Lớp cấu tạo">
              {LAYERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected === item.id}
                  onClick={() => {
                    setSelected(item.id);
                    playCraftSound(LAYER_SOUND[item.id]);
                    if (explode < 0.3) {
                      setExplode(0.55);
                      scene.current?.setExplode(0.55);
                    }
                  }}
                  className={chip(focus === item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <section
              aria-live="polite"
              className="grid gap-3 rounded-card border border-paper-edge bg-paper-light p-5 shadow-card"
            >
              <h3 className="font-display text-2xl font-semibold text-brand-dark">{layer.label}</h3>
              <p>{layer.note}</p>
              <p className="text-sm text-ink-muted">
                Công đoạn: <span className="font-medium text-ink">{layer.stages.join(' · ')}</span>
              </p>
              <Link
                to="#cong-doan"
                className="inline-flex min-h-touch items-center text-sm font-medium text-brand underline hover:text-brand-dark"
              >
                Xem 9 công đoạn làm quạt
              </Link>
            </section>
            <p className="text-sm text-ink-muted">
              Rê chuột lên quạt để xem từng lớp; kéo để xoay. Khép quạt lại, chim én cùng lá trúc,
              hoa đào hay nét chữ trong tranh sẽ bay ra. Quạt là mô hình minh họa, ảnh thật của từng
              sản phẩm có ở trang sản phẩm.
            </p>
          </>
        ) : (
          <DesignPanel
            design={design}
            onChange={changeDesign}
            onRequest={requestQuote}
            sceneReady={ready && !failed}
            saveFailed={saveFailed}
            strokes={strokes}
            onStrokes={setStrokes}
          />
        )}
      </div>

      <div className="order-1 grid min-w-0 gap-3 lg:order-2">
        <div className="relative aspect-[5/4] w-full">
          <div
            aria-hidden="true"
            className={cn(
              'absolute left-1/2 top-[3%] aspect-square w-[72%] -translate-x-1/2 rounded-full border border-brand-200/70 bg-brand-50 transition-opacity duration-700',
              backlit && 'opacity-0',
            )}
          />
          <div aria-hidden="true" className={cn('vc-lamp-room', backlit && 'is-on')} />
          <canvas
            ref={canvas}
            role="img"
            aria-label="Quạt giấy Chàng Sơn dựng 3D, tự xoay chậm. Kéo để xoay."
            className={cn(
              'absolute inset-0 h-full w-full cursor-grab touch-pan-y motion-safe:transition-opacity motion-safe:duration-base',
              ready ? 'opacity-100' : 'opacity-0',
            )}
          />
          {failed && (
            <p className="absolute inset-0 grid place-items-center p-6 text-center text-ink-muted">
              Trình duyệt này không hiển thị được mô hình 3D.
            </p>
          )}
        </div>

        {/* Controls sit under the fan so they never cover it. */}
        <div className="grid gap-3 rounded-card bg-ink p-4 text-paper-light">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Góc nhìn">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-200">
              Góc nhìn
            </span>
            {PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={preset === item.id}
                onClick={() => choosePreset(item.id)}
                className={chip(preset === item.id, true)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Slider
              label="Độ xòe"
              value={Math.round(spread)}
              min={SPREAD_MIN}
              max={SPREAD_MAX}
              onChange={(value) => {
                setSpread(value);
                scene.current?.setSpread(value);
              }}
              display={`${Math.round(spread)}°`}
            />
            <Slider
              label="Tách lớp"
              value={Math.round(explode * 100)}
              min={0}
              max={100}
              onChange={(value) => {
                setExplode(value / 100);
                scene.current?.setExplode(value / 100, false);
              }}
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
              className={chip(backlit, true)}
            >
              Soi đèn sau quạt
            </button>
            <button
              type="button"
              aria-pressed={spin}
              onClick={() => setSpin((value) => !value)}
              className={chip(spin, true)}
            >
              Tự xoay: {spin ? 'bật' : 'tắt'}
            </button>
            <button
              type="button"
              onClick={() => {
                // Closing lets the swallows fly out of the painting; opening calls them home.
                const next = spread < 90 ? SPREAD_OPEN : SPREAD_MIN;
                setSpread(next);
                scene.current?.setSpread(next, true);
              }}
              className={chip(spread < 90, true)}
            >
              {spread < 90 ? 'Mở quạt' : 'Khép quạt'}
            </button>
            <button
              type="button"
              onClick={() => scene.current?.reveal(2600)}
              className={chip(false, true)}
            >
              Vẽ lại tranh
            </button>
            {canTilt() && (
              <button
                type="button"
                aria-pressed={tilt}
                onClick={() => void toggleTilt()}
                className={chip(tilt, true)}
              >
                Nghiêng máy để xoay: {tilt ? 'bật' : 'tắt'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
