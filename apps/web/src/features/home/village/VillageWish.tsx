import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { cn } from '../../../shared/ui';
import { BrushHeading, NightSparks, TornEdge } from './villageArt';
import {
  addWish,
  cleanWish,
  readWishes,
  saveWishes,
  WISH_IDEAS,
  WISH_MAX_LENGTH,
  wishFontSizes,
  wishLines,
  wishRadii,
  wishSpot,
  type Wish,
} from './wishData';

// SCR-01 closing scene (FR-SHOW-11): "Gửi lời theo gió". The visitor brushes a wish onto a hand-painted
// paper fan; on release the fan waves a few strokes (gusts curl up around it), then rides its own wind
// up to rest by the moon as a little fan beside the ones this visitor sent before; tap one to read it.
// Wishes stay on this device only. Motion is transform / opacity; loops run only while the scene is on
// screen; with reduced motion the little fan simply appears in the sky.

const SPREAD = 164; // degrees, guard to guard
const OUTER = 205;
const INNER = 84;
const PLEATS = 18;
const TEXT_SPAN = 112; // degrees the wish may cover
const WAVE_MS = 1150;
const FLIGHT_MS = 2900;

type Phase = 'idle' | 'wave' | 'fly' | 'return';

function pt(deg: number, r: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [Math.round(Math.sin(rad) * r * 10) / 10, Math.round(-Math.cos(rad) * r * 10) / 10];
}

const P = (deg: number, r: number) => pt(deg, r).join(' ');

function wedge(a: number, b: number, r1: number, r2: number): string {
  return `M${P(a, r1)} L${P(a, r2)} A${r2} ${r2} 0 0 1 ${P(b, r2)} L${P(b, r1)} A${r1} ${r1} 0 0 0 ${P(a, r1)}Z`;
}

function arc(a: number, b: number, r: number): string {
  return `M${P(a, r)} A${r} ${r} 0 0 1 ${P(b, r)}`;
}

const HALF = SPREAD / 2;
const STEP = SPREAD / PLEATS;
const PLEAT_EDGES = Array.from({ length: PLEATS + 1 }, (_, i) => -HALF + i * STEP);

/** A bamboo leaf: a slim pointed blade from `x y`, `len` long, turned `deg`. */
function leaf(x: number, y: number, len: number, deg: number) {
  return (
    <path
      key={`${x}-${y}-${deg}`}
      d={`M0 0 Q${len * 0.45} ${-len * 0.13} ${len} 0 Q${len * 0.45} ${len * 0.1} 0 0Z`}
      transform={`translate(${x} ${y}) rotate(${deg})`}
    />
  );
}

function PaintedFan({ text }: { text: string }) {
  const id = useId().replace(/:/g, '');
  const lines = wishLines(text);
  const radii = wishRadii(Math.max(lines.length, 1));
  const sizes = wishFontSizes(lines.length ? lines : ['lời chúc của bạn…'], TEXT_SPAN);
  const sun = pt(70, 168);
  return (
    <svg className="vc-wish-fan" viewBox="-232 -230 464 330" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}-paper`} cx="0" cy="0" r={OUTER} gradientUnits="userSpaceOnUse">
          <stop offset="0.4" stopColor="#fdf6e2" />
          <stop offset="0.8" stopColor="#f6e8c6" />
          <stop offset="1" stopColor="#ead5a4" />
        </radialGradient>
        <linearGradient id={`${id}-lacquer`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#4a110b" />
          <stop offset="0.45" stopColor="#9b2a1c" />
          <stop offset="1" stopColor="#5a160e" />
        </linearGradient>
        <linearGradient id={`${id}-tassel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c8372d" />
          <stop offset="1" stopColor="#7d1a12" />
        </linearGradient>
        <radialGradient id={`${id}-gold`} cx="0.35" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#fbe7a6" />
          <stop offset="1" stopColor="#a87a2c" />
        </radialGradient>
        <clipPath id={`${id}-leaf`}>
          <path d={wedge(-HALF, HALF, INNER, OUTER)} />
        </clipPath>
        {radii.map((r, i) => (
          <path key={r} id={`${id}-line${i}`} d={arc(-TEXT_SPAN / 2, TEXT_SPAN / 2, r)} />
        ))}
      </defs>

      {/* bamboo ribs fanning out from the rivet */}
      <g className="vc-wish-ribs">
        {PLEAT_EDGES.map((deg) => {
          const [x, y] = pt(deg, INNER + 4);
          return (
            <g key={deg}>
              <line x1="0" y1="0" x2={x} y2={y} className="vc-wish-rib" />
              <line x1="0" y1="0" x2={x} y2={y} className="vc-wish-rib-lit" />
            </g>
          );
        })}
      </g>

      {/* the painted leaf */}
      <g clipPath={`url(#${id}-leaf)`}>
        <path d={wedge(-HALF, HALF, INNER, OUTER)} fill={`url(#${id}-paper)`} />
        <circle cx={sun[0]} cy={sun[1]} r="18" className="vc-wish-sun" />
        <g className="vc-wish-swallows">
          <path
            d="M-6 0 Q-3 -4 0 0 Q3 -4 6 0"
            transform={`translate(${sun[0] - 52} ${sun[1] + 4}) scale(1.6)`}
          />
          <path
            d="M-6 0 Q-3 -4 0 0 Q3 -4 6 0"
            transform={`translate(${sun[0] - 30} ${sun[1] - 18}) scale(1.15)`}
          />
        </g>
        <path
          className="vc-wish-hill is-far"
          d="M-232 -40 Q-200 -78 -168 -60 Q-140 -104 -100 -82 Q-66 -118 -30 -96 Q0 -112 34 -94 Q70 -124 104 -86 Q140 -108 170 -66 Q200 -84 232 -46 V20 H-232Z"
        />
        <path
          className="vc-wish-hill is-near"
          d="M-232 -14 Q-196 -52 -160 -34 Q-120 -72 -84 -48 Q-46 -88 -8 -66 Q30 -92 64 -62 Q104 -84 140 -44 Q180 -62 232 -20 V20 H-232Z"
        />
        <g className="vc-wish-bamboo">
          <path d={`M${P(-70, 92)} L${P(-63, 208)}`} />
          <path d={`M${P(-61, 90)} L${P(-56, 190)}`} className="is-thin" />
          {[110, 140, 170].map((r) => {
            const [x, y] = pt(-68, r);
            return (
              <rect
                key={r}
                x={x - 3.4}
                y={y - 1}
                width="6.8"
                height="2"
                rx="1"
                transform={`rotate(-68 ${x} ${y})`}
              />
            );
          })}
        </g>
        <g className="vc-wish-leaves">
          {leaf(...pt(-66, 150), 30, -20)}
          {leaf(...pt(-66, 150), 26, 18)}
          {leaf(...pt(-64, 178), 34, -36)}
          {leaf(...pt(-64, 178), 28, 4)}
          {leaf(...pt(-60, 128), 24, -8)}
        </g>
        {PLEAT_EDGES.slice(0, -1).map((deg, i) => (
          <path
            key={deg}
            d={wedge(deg, deg + STEP, INNER, OUTER)}
            className={i % 2 ? 'vc-wish-shade' : 'vc-wish-lit'}
          />
        ))}
        <path d={arc(-HALF, HALF, OUTER - 12)} className="vc-wish-band" />
        <path d={arc(-HALF, HALF, OUTER - 4)} className="vc-wish-gold" />
        <path d={arc(-HALF, HALF, OUTER - 19)} className="vc-wish-gold is-thin" />
        <path d={arc(-HALF, HALF, INNER + 6)} className="vc-wish-gold" />
      </g>

      {/* the wish, brushed across the middle of the leaf */}
      <g className="vc-wish-words">
        {(lines.length ? lines : ['lời chúc của bạn…']).map((line, i) => (
          <text
            key={i}
            className={cn('vc-wish-ink', !lines.length && 'is-hint')}
            fontSize={sizes[i]}
          >
            <textPath
              href={`#${id}-line${i}`}
              startOffset="50%"
              textAnchor="middle"
              dominantBaseline="central"
            >
              {line}
            </textPath>
          </text>
        ))}
      </g>
      <g className="vc-wish-seal" transform={`translate(${P(62, 116)}) rotate(14)`}>
        <rect x="-14" y="-14" width="28" height="28" rx="3" />
        <text y="-2" fontSize="9.5">
          CHÀNG
        </text>
        <text y="9" fontSize="9.5">
          SƠN
        </text>
      </g>

      {/* lacquered guard sticks with gold tips */}
      {[-HALF - 1.6, HALF + 1.6].map((deg) => {
        const [x1, y1] = pt(deg, 10);
        const [x2, y2] = pt(deg, OUTER + 8);
        const [gx, gy] = pt(deg, OUTER + 2);
        return (
          <g key={deg}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={`url(#${id}-lacquer)`}
              className="vc-wish-guard"
            />
            <circle cx={gx} cy={gy} r="4.5" fill={`url(#${id}-gold)`} />
          </g>
        );
      })}

      {/* silk tassel hanging from the rivet */}
      <g className="vc-wish-tassel">
        <path d="M0 6 C 2 18 -2 26 0 36" className="vc-wish-cord" />
        <circle cy="38" r="5.5" fill={`url(#${id}-tassel)`} />
        <rect x="-4.5" y="43" width="9" height="4" rx="1" fill={`url(#${id}-gold)`} />
        <path d="M-5 47 L-8 86 Q0 90 8 86 L5 47Z" fill={`url(#${id}-tassel)`} />
        <path d="M-3 50 L-4 84 M0 50 L0 86 M3 50 L4 84" className="vc-wish-strands" />
      </g>
      <circle r="10" fill={`url(#${id}-gold)`} className="vc-wish-rivet" />
      <circle r="3.2" className="vc-wish-rivet-dot" />
    </svg>
  );
}

/** The little fan a wish becomes in the sky (and the decor fans drifting up behind the hills). */
function MiniFan({ className }: { className?: string }) {
  return (
    <svg
      className={cn('vc-wish-mini', className)}
      viewBox="-60 -58 120 72"
      aria-hidden="true"
      focusable="false"
    >
      <path d={wedge(-80, 80, 20, 54)} className="vc-wish-mini-leaf" />
      <path d={arc(-80, 80, 50)} className="vc-wish-mini-band" />
      <circle cx={pt(46, 38)[0]} cy={pt(46, 38)[1]} r="6" className="vc-wish-mini-sun" />
      {[-80, -40, 0, 40, 80].map((deg) => {
        const [x, y] = pt(deg, 22);
        return <line key={deg} x1="0" y1="0" x2={x} y2={y} className="vc-wish-mini-rib" />;
      })}
      <circle r="3.5" className="vc-wish-mini-rivet" />
    </svg>
  );
}

export function VillageWish() {
  const root = useRef<HTMLElement>(null);
  const heaven = useRef<HTMLDivElement>(null);
  const fanBox = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const flight = useRef<Animation>();
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [live, setLive] = useState(false);
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState<string>();
  const [fresh, setFresh] = useState<string>();
  const [sent, setSent] = useState('');
  const clean = cleanWish(text);
  const busy = phase === 'wave' || phase === 'fly';

  useEffect(() => setWishes(readWishes()), []);
  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      flight.current?.cancel();
    },
    [],
  );

  // Loops (drifting fans, bobbing) only run while the scene is on screen.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === 'undefined') return setLive(true);
    const io = new IntersectionObserver(([entry]) => setLive(Boolean(entry?.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  function land(wish: string) {
    const next = addWish(wishes, wish);
    setWishes(next);
    setFresh(next.at(-1)?.id);
    setText('');
    setSent('');
    setPhase('return');
    // The big fan comes back fresh only after the little one has taken its place in the sky.
    later(() => {
      flight.current?.cancel();
      flight.current = undefined;
    }, 0);
    later(() => setPhase('idle'), 700);
    later(() => setFresh(undefined), 1600);
    setStatus(
      'Quạt đã cưỡi gió lên đậu cạnh trăng. Chạm vào một chiếc quạt nhỏ để đọc lại lời chúc.',
    );
  }

  function release(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!clean || busy) return;
    const wish = clean;
    setSent(wish);
    setStatus('');
    setOpen(undefined);
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (still || typeof Element.prototype.animate !== 'function') return land(wish);

    setPhase('wave');
    later(() => {
      const sky = heaven.current?.getBoundingClientRect();
      const box = fanBox.current;
      const fan = box?.getBoundingClientRect();
      if (!sky || !box || !fan) return land(wish);
      setPhase('fly');
      // Fly from where the fan stands to exactly where its little fan will rest.
      const spot = wishSpot(Math.min(wishes.length, 11));
      const dx = sky.left + (spot.x / 100) * sky.width - (fan.left + fan.width / 2);
      const dy = sky.top + (spot.y / 100) * sky.height - (fan.top + fan.height / 2);
      const end = 64 / fan.width;
      const at = (fx: number, fy: number, sway: number, scale: number, turn: number) =>
        `translate(${(dx * fx + sway).toFixed(1)}px, ${(dy * fy).toFixed(1)}px) scale(${scale.toFixed(3)}) rotate(${turn}deg)`;
      flight.current = box.animate(
        [
          { transform: at(0, 0, 0, 1, 0), opacity: 1 },
          { transform: at(0.03, 0.12, -8, 0.94, -7), offset: 0.14 },
          { transform: at(0.22, 0.36, 34, 0.7, 11), offset: 0.36 },
          { transform: at(0.52, 0.64, -30, 0.44, -13), offset: 0.6 },
          { transform: at(0.84, 0.9, 14, Math.max(end * 1.5, 0.2), 7), offset: 0.84 },
          { transform: at(1, 1, 0, end, 0), opacity: 1, offset: 0.97 },
          { transform: at(1, 1, 0, end, 0), opacity: 0 },
        ],
        { duration: FLIGHT_MS, easing: 'cubic-bezier(0.45, 0, 0.3, 1)', fill: 'forwards' },
      );
      flight.current.onfinish = () => land(wish);
    }, WAVE_MS);
  }

  function clearMine() {
    saveWishes([]);
    setWishes([]);
    setOpen(undefined);
    setStatus('Đã gỡ các chiếc quạt của bạn trên máy này.');
  }

  return (
    <section
      ref={root}
      className={cn('vc-gate vc-wish', live && 'is-live')}
      aria-labelledby="vc-wish-title"
    >
      <div className="vc-gate-sky" aria-hidden="true">
        <span className="vc-night-stars" />
      </div>
      <div className="vc-wish-drifts" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className="vc-wish-drift" style={{ ['--i' as string]: i }}>
            <MiniFan />
          </span>
        ))}
      </div>
      <Hills />
      <span className="vc-gate-mist" aria-hidden="true" />
      <NightSparks mode="fireflies" />

      <div ref={heaven} className="vc-wish-heaven">
        <span className="vc-wish-moon" aria-hidden="true" />
        {wishes.map((wish, index) => {
          const spot = wishSpot(index);
          const shown = open === wish.id;
          return (
            <button
              key={wish.id}
              type="button"
              className={cn('vc-wish-mine', shown && 'is-open', fresh === wish.id && 'is-fresh')}
              style={{ left: `${spot.x}%`, top: `${spot.y}%`, ['--i' as string]: index }}
              aria-label={`Lời chúc của bạn: ${wish.text}`}
              aria-expanded={shown}
              onClick={() => setOpen(shown ? undefined : wish.id)}
            >
              <MiniFan />
              <span className="vc-wish-note" aria-hidden="true">
                {wish.text}
              </span>
            </button>
          );
        })}
      </div>

      <div className="vc-wish-stage relative mx-auto w-full max-w-page px-4 pb-28 pt-16 sm:px-6 sm:pb-36 sm:pt-24">
        <div className="vc-wish-copy">
          <BrushHeading
            id="vc-wish-title"
            kicker="Trước khi rời làng"
            title="Gửi lời theo gió"
            sub="viết lên lá quạt, quạt vẫy gió bay lên trăng"
          >
            <p className="vc-wish-lead">
              Mỗi chiếc quạt Chàng Sơn gói một lời gửi gắm. Viết một lời chúc lên lá quạt rồi vẫy:
              quạt sẽ cưỡi chính làn gió ấy bay lên đậu cạnh trăng. Lời chúc chỉ lưu trên máy của
              bạn.
            </p>
          </BrushHeading>

          <form className="vc-wish-form" onSubmit={release}>
            <label className="vc-wish-label" htmlFor="vc-wish-input">
              Lời chúc của bạn
            </label>
            <div className="vc-wish-field">
              <input
                id="vc-wish-input"
                value={text}
                maxLength={WISH_MAX_LENGTH}
                autoComplete="off"
                placeholder="Viết lời chúc của bạn…"
                disabled={busy}
                onChange={(event) => setText(event.target.value)}
              />
              <span className="vc-wish-counter" aria-hidden="true">
                {text.length}/{WISH_MAX_LENGTH}
              </span>
            </div>
            <div className="vc-wish-ideas" role="group" aria-label="Gợi ý lời chúc">
              {WISH_IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  disabled={busy}
                  aria-pressed={text === idea}
                  onClick={() => setText(idea)}
                >
                  {idea}
                </button>
              ))}
            </div>
            <button type="submit" className="vc-wish-send" disabled={!clean || busy}>
              <MiniFan className="is-icon" />
              {busy ? 'Quạt đang bay…' : 'Vẫy quạt gửi gió'}
            </button>
            <p className="vc-wish-status" role="status" aria-live="polite">
              {status}
            </p>
            {wishes.length > 0 && (
              <p className="vc-wish-count">
                Trên trời Chàng Sơn có {wishes.length} chiếc quạt của bạn.{' '}
                <button type="button" onClick={clearMine} disabled={busy}>
                  Gỡ quạt của tôi
                </button>
              </p>
            )}
          </form>
        </div>

        <div
          ref={fanBox}
          className={cn(
            'vc-wish-fanbox',
            phase === 'wave' && 'is-waving',
            phase === 'fly' && 'is-flying',
            phase === 'return' && 'is-return',
          )}
        >
          <span className="vc-wish-gusts" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className="vc-wish-gust" style={{ ['--i' as string]: i }} />
            ))}
          </span>
          <div className="vc-wish-swing">
            <PaintedFan text={busy ? sent : text} />
          </div>
          <span className="vc-wish-fan-shadow" aria-hidden="true" />
        </div>
      </div>
      <TornEdge side="bottom" className="text-paper" />
    </section>
  );
}

function Hills() {
  return (
    <svg
      className="vc-gate-hills"
      viewBox="0 0 1600 400"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="vc-gate-hill-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4f9285" />
          <stop offset="1" stopColor="#1e4f4a" stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id="vc-gate-hill-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24594f" />
          <stop offset="1" stopColor="#0f2b27" />
        </linearGradient>
      </defs>
      <path
        d="M0 210Q120 110 240 170Q330 60 470 150Q560 90 660 140Q780 40 930 130Q1040 80 1140 150Q1260 50 1400 140Q1500 100 1600 160V400H0Z"
        fill="url(#vc-gate-hill-far)"
        opacity="0.5"
      />
      <path
        d="M0 300Q150 210 300 262Q420 180 560 250Q700 196 820 258Q960 170 1100 250Q1250 206 1380 268Q1500 236 1600 280V400H0Z"
        fill="url(#vc-gate-hill-near)"
        opacity="0.92"
      />
    </svg>
  );
}
