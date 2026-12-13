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
  wishFontSize,
  wishLines,
  wishSpot,
  type Wish,
} from './wishData';

// SCR-01 closing scene (FR-SHOW-11): "Thả đèn gửi lời chúc". The visitor brushes a wish on a paper fan;
// on release its pleats fold into one stick, the fan turns into a sky lantern and the lantern sways up
// to rest by the moon, next to the ones this visitor sent before (tap one to read it again). Wishes stay
// on this device only. Motion is transform / opacity; loops run only while the scene is on screen; with
// reduced motion the lantern simply appears in the sky.

const PLEATS = 16;
const SPREAD = 160; // degrees, from guard to guard
const OUTER = 200;
const INNER = 76;
const FOLD_MS = 720;
const FLIGHT_MS = 3400;

type Phase = 'idle' | 'fold' | 'fly';

function pt(deg: number, r: number): string {
  const rad = (deg * Math.PI) / 180;
  return `${(Math.sin(rad) * r).toFixed(1)} ${(-Math.cos(rad) * r).toFixed(1)}`;
}

function wedge(a: number, b: number, r1: number, r2: number): string {
  return `M${pt(a, r1)} L${pt(a, r2)} A${r2} ${r2} 0 0 1 ${pt(b, r2)} L${pt(b, r1)} A${r1} ${r1} 0 0 0 ${pt(a, r1)}Z`;
}

function arc(a: number, b: number, r: number): string {
  return `M${pt(a, r)} A${r} ${r} 0 0 1 ${pt(b, r)}`;
}

const STEP = SPREAD / PLEATS;
const PLEAT_SHAPES = Array.from({ length: PLEATS }, (_, i) => {
  const a = -SPREAD / 2 + i * STEP;
  const b = a + STEP;
  return { a, b, mid: (a + b) / 2, i };
});

function Lantern({ className }: { className?: string }) {
  return (
    <span className={cn('vc-wish-lantern', className)} aria-hidden="true">
      <span className="vc-wish-halo" />
      <span className="vc-wish-body" />
      <span className="vc-wish-flame" />
    </span>
  );
}

function PaperFan({ text, folded }: { text: string; folded: boolean }) {
  const id = useId().replace(/:/g, '');
  const lines = wishLines(text);
  const size = wishFontSize(lines);
  const radii = lines.length > 1 ? [166, 134] : [150];
  return (
    <svg
      className={cn('vc-wish-fan', folded && 'is-folded')}
      viewBox="-215 -212 430 236"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id={`${id}-paper`}
          x1="0"
          y1="-200"
          x2="0"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#fbf1d8" />
          <stop offset="1" stopColor="#efdcb2" />
        </linearGradient>
        {radii.map((r, i) => (
          <path key={r} id={`${id}-line${i}`} d={arc(-66, 66, r)} />
        ))}
      </defs>
      {PLEAT_SHAPES.map(({ a, b, mid, i }) => (
        <g
          key={i}
          className="vc-wish-pleat"
          style={{ ['--to' as string]: `${-mid}deg`, ['--d' as string]: `${Math.abs(mid) * 3}ms` }}
        >
          <line
            x1="0"
            y1="0"
            x2={pt(a, INNER).split(' ')[0]}
            y2={pt(a, INNER).split(' ')[1]}
            className="vc-wish-rib"
          />
          <path d={wedge(a, b, INNER, OUTER)} fill={`url(#${id}-paper)`} />
          <path d={wedge(a, b, INNER, OUTER)} className={i % 2 ? 'vc-wish-shade' : 'vc-wish-lit'} />
          <path d={arc(a, b, OUTER - 7)} className="vc-wish-band" />
          <path d={arc(a, b, INNER + 7)} className="vc-wish-gold" />
        </g>
      ))}
      <g className="vc-wish-guard" style={{ ['--to' as string]: `${SPREAD / 2}deg` }}>
        <path
          d={`M${pt(-SPREAD / 2 - 1.2, 6)} L${pt(-SPREAD / 2 - 1.2, OUTER + 6)} L${pt(-SPREAD / 2 + 1.4, OUTER + 6)} L${pt(-SPREAD / 2 + 1.4, 6)}Z`}
        />
      </g>
      <g className="vc-wish-guard" style={{ ['--to' as string]: `${-SPREAD / 2}deg` }}>
        <path
          d={`M${pt(SPREAD / 2 - 1.4, 6)} L${pt(SPREAD / 2 - 1.4, OUTER + 6)} L${pt(SPREAD / 2 + 1.2, OUTER + 6)} L${pt(SPREAD / 2 + 1.2, 6)}Z`}
        />
      </g>
      <g className="vc-wish-words">
        {lines.length ? (
          lines.map((line, i) => (
            <text key={i} className="vc-wish-ink" fontSize={size}>
              <textPath href={`#${id}-line${i}`} startOffset="50%" textAnchor="middle">
                {line}
              </textPath>
            </text>
          ))
        ) : (
          <text className="vc-wish-ink is-hint" fontSize={24}>
            <textPath href={`#${id}-line0`} startOffset="50%" textAnchor="middle">
              lời chúc của bạn…
            </textPath>
          </text>
        )}
        <g className="vc-wish-seal" transform="translate(118 -58) rotate(12)">
          <rect x="-13" y="-13" width="26" height="26" rx="3" />
          <text y="-1" fontSize="9">
            CHÀNG
          </text>
          <text y="9" fontSize="9">
            SƠN
          </text>
        </g>
      </g>
      <circle r="7.5" className="vc-wish-rivet" />
      <circle r="2.6" className="vc-wish-rivet-dot" />
    </svg>
  );
}

export function VillageWish() {
  const root = useRef<HTMLElement>(null);
  const heaven = useRef<HTMLDivElement>(null);
  const fanBox = useRef<HTMLDivElement>(null);
  const flyer = useRef<HTMLSpanElement>(null);
  const timers = useRef<number[]>([]);
  const flight = useRef<Animation>();
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [live, setLive] = useState(false);
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState<string>();
  const clean = cleanWish(text);

  useEffect(() => setWishes(readWishes()), []);
  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      flight.current?.cancel();
    },
    [],
  );

  // Loops (rising lanterns, bobbing, flicker) only run while the scene is on screen.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === 'undefined') return setLive(true);
    const io = new IntersectionObserver(([entry]) => setLive(Boolean(entry?.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  function land(wish: string) {
    // The resting lantern takes over from the flyer at the same spot.
    flight.current?.cancel();
    flight.current = undefined;
    setWishes((current) => addWish(current, wish));
    setText('');
    setPhase('idle');
    setStatus('Đèn đã bay lên cạnh trăng. Chạm vào một chiếc đèn để đọc lại lời chúc.');
  }

  function release(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!clean || phase !== 'idle') return;
    const wish = clean;
    setStatus('');
    setOpen(undefined);
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (still || typeof Element.prototype.animate !== 'function') return land(wish);

    setPhase('fold');
    later(() => {
      const sky = heaven.current?.getBoundingClientRect();
      const fan = fanBox.current?.getBoundingClientRect();
      const el = flyer.current;
      if (!sky || !fan || !el) return land(wish);
      setPhase('fly');
      // Start where the folded fan stands; end exactly where this lantern will rest.
      const spot = wishSpot(Math.min(wishes.length, 11));
      const from = {
        x: fan.left + fan.width / 2 - sky.left,
        y: fan.top + fan.height * 0.42 - sky.top,
      };
      const to = { x: (spot.x / 100) * sky.width, y: (spot.y / 100) * sky.height };
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const at = (f: number, sway: number, s: number) =>
        `translate(${(from.x + dx * f + sway).toFixed(1)}px, ${(from.y + dy * f).toFixed(1)}px) translate(-50%, -50%) scale(${s})`;
      flight.current = el.animate(
        [
          { transform: at(0, 0, 0.3), opacity: 0 },
          { transform: at(0.02, 0, 1.08), opacity: 1, offset: 0.1 },
          { transform: at(0.22, 26, 1), offset: 0.3 },
          { transform: at(0.48, -22, 0.86), offset: 0.55 },
          { transform: at(0.76, 14, 0.7), offset: 0.8 },
          { transform: at(1, 0, 0.6), opacity: 1 },
        ],
        { duration: FLIGHT_MS, easing: 'cubic-bezier(0.42, 0.05, 0.3, 1)', fill: 'both' },
      );
      flight.current.onfinish = () => land(wish);
    }, FOLD_MS);
  }

  function clearMine() {
    saveWishes([]);
    setWishes([]);
    setOpen(undefined);
    setStatus('Đã gỡ các chiếc đèn của bạn trên máy này.');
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
            <Lantern />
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
              className={cn('vc-wish-mine', shown && 'is-open')}
              style={{ left: `${spot.x}%`, top: `${spot.y}%`, ['--i' as string]: index }}
              aria-label={`Lời chúc của bạn: ${wish.text}`}
              aria-expanded={shown}
              onClick={() => setOpen(shown ? undefined : wish.id)}
            >
              <Lantern />
              <span className="vc-wish-note" aria-hidden="true">
                {wish.text}
              </span>
            </button>
          );
        })}
        <span
          ref={flyer}
          className={cn('vc-wish-flyer', phase === 'fly' && 'is-flying')}
          aria-hidden="true"
        >
          <Lantern />
        </span>
      </div>

      <div className="vc-wish-stage relative mx-auto w-full max-w-page px-4 pb-28 pt-16 sm:px-6 sm:pb-36 sm:pt-24">
        <div className="vc-wish-copy">
          <BrushHeading
            id="vc-wish-title"
            kicker="Trước khi rời làng"
            title="Thả đèn gửi lời chúc"
            sub="viết lên lá quạt, gió đưa lên trăng"
          >
            <p className="vc-wish-lead">
              Mỗi chiếc quạt Chàng Sơn gói một lời gửi gắm. Viết một lời chúc lên lá quạt: quạt sẽ
              gập lại thành đèn trời và bay lên cạnh trăng. Lời chúc chỉ lưu trên máy của bạn.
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
                disabled={phase !== 'idle'}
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
                  disabled={phase !== 'idle'}
                  onClick={() => setText(idea)}
                >
                  {idea}
                </button>
              ))}
            </div>
            <button type="submit" className="vc-wish-send" disabled={!clean || phase !== 'idle'}>
              <Lantern className="is-icon" />
              {phase === 'idle' ? 'Thả đèn' : 'Đèn đang bay…'}
            </button>
            <p className="vc-wish-status" role="status" aria-live="polite">
              {status}
            </p>
            {wishes.length > 0 && (
              <p className="vc-wish-count">
                Trên trời Chàng Sơn có {wishes.length} chiếc đèn của bạn.{' '}
                <button type="button" onClick={clearMine} disabled={phase !== 'idle'}>
                  Gỡ đèn của tôi
                </button>
              </p>
            )}
          </form>
        </div>

        <div
          ref={fanBox}
          className={cn(
            'vc-wish-fanbox',
            phase !== 'idle' && 'is-away',
            phase === 'fly' && 'is-gone',
          )}
        >
          <PaperFan text={phase === 'idle' ? text : clean || text} folded={phase !== 'idle'} />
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
