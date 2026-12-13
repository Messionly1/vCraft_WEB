import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { cn } from '../../../shared/ui';
import { BrushHeading, NightSparks, TornEdge } from './villageArt';
import {
  addWish,
  cleanWish,
  flightFrames,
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

// SCR-01 closing scene (FR-SHOW-11): "Gửi lời theo gió". The visitor brushes a wish onto a gilded,
// hand-painted folding fan. The fan is built pleat by pleat, so it folds like a real one: it flicks
// open when the scene comes into view; on release the wrist fans it three times (it tilts back and
// snaps forward in 3D, each stroke sending a curl of wind and a flurry of peach petals), then it rides
// its own wind up to the moon, folding and opening like a wing, trailing gold dust, and rests there
// as a little fan the visitor can tap to read. Wishes stay on this device only. Motion is transform /
// opacity plus the fold amount (one registered custom property); loops run only while the scene is on
// screen; with reduced motion the fan stays open and the little fan simply appears in the sky.

const SPREAD = 164; // degrees, guard to guard
const OUTER = 205;
const INNER = 84;
const PLEATS = 18;
const TEXT_SPAN = 112; // degrees the wish may cover
const UNFOLD_MS = 1100;
const WAVE_MS = 1900;
const FLIGHT_MS = 3300;
const TRAIL = 7;
const PETALS = 18;

type Phase = 'shut' | 'unfold' | 'idle' | 'wave' | 'fly' | 'return';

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

/** Flecks of gold leaf scattered over the paper (fixed, so every render paints the same fan). */
const FLECKS = Array.from({ length: 48 }, (_, i) => {
  const deg = -HALF + 5 + (((i * 47) % 97) / 97) * (SPREAD - 10);
  const r = INNER + 26 + (((i * 71) % 89) / 89) * (OUTER - INNER - 46);
  const [x, y] = pt(deg, r);
  return { x, y, s: 1 + ((i * 13) % 7) * 0.28, turn: (i * 53) % 90 };
});

/** Lotus-petal frieze along the inner rim. */
const LOTUS = Array.from({ length: Math.floor((SPREAD - 4) / 7) }, (_, i) => -HALF + 2 + i * 7);

/** Petals the strokes blow up and away: start spot, drift, spin, and which stroke sends them. */
const PETAL_STYLE = Array.from({ length: PETALS }, (_, i) => ({
  ['--vc-wish-g' as string]: i % 3,
  ['--vc-wish-px' as string]: `${14 + ((i * 29) % 70)}%`,
  ['--vc-wish-py' as string]: `${6 + ((i * 17) % 34)}%`,
  ['--vc-wish-dx' as string]: `${-70 + ((i * 37) % 190)}px`,
  ['--vc-wish-dy' as string]: `${-(170 + ((i * 53) % 200))}px`,
  ['--vc-wish-sw' as string]: `${(i % 2 ? 1 : -1) * (24 + ((i * 11) % 40))}px`,
  ['--vc-wish-spin' as string]: `${(i % 2 ? 1 : -1) * (200 + ((i * 97) % 340))}deg`,
})) as CSSProperties[];

/** Curls of wind, one per stroke, drawn in the fan's own coordinates. */
const WINDS = [
  'M-160 -120 C -210 -200 -120 -280 -40 -270 C 10 -264 6 -216 -30 -222 C -52 -226 -46 -250 -26 -248',
  'M-10 -190 C -40 -260 40 -320 100 -296 C 144 -278 126 -236 96 -246 C 78 -252 84 -274 104 -270',
  'M150 -130 C 140 -210 220 -270 260 -230 C 288 -200 262 -168 240 -184 C 226 -194 236 -214 254 -208',
];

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

/** A five-petal peach blossom with a gold heart. */
function blossom([x, y]: [number, number], size: number) {
  return (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y})`} className="vc-wish-blossom">
      {[0, 72, 144, 216, 288].map((deg) => {
        const [px, py] = pt(deg, size * 0.62);
        return <circle key={deg} cx={px} cy={py} r={size * 0.55} />;
      })}
      <circle r={size * 0.32} className="vc-wish-blossom-heart" />
    </g>
  );
}

function PaintedFan({ text }: { text: string }) {
  const id = useId().replace(/:/g, '');
  const lines = wishLines(text);
  const shown = lines.length ? lines : ['lời chúc của bạn…'];
  const radii = wishRadii(shown.length);
  const sizes = wishFontSizes(shown, TEXT_SPAN);
  const sun = pt(70, 168);
  return (
    <svg className="vc-wish-fan" viewBox="-232 -230 464 340" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}-paper`} cx="0" cy="0" r={OUTER} gradientUnits="userSpaceOnUse">
          <stop offset="0.4" stopColor="#fff8e6" />
          <stop offset="0.78" stopColor="#f8e9c4" />
          <stop offset="1" stopColor="#e9cf96" />
        </radialGradient>
        <linearGradient id={`${id}-lacquer`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3c0c07" />
          <stop offset="0.45" stopColor="#a52d1d" />
          <stop offset="1" stopColor="#4f130b" />
        </linearGradient>
        <radialGradient id={`${id}-gold`} cx="0.35" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#fff0b8" />
          <stop offset="0.55" stopColor="#e2b553" />
          <stop offset="1" stopColor="#9a6c22" />
        </radialGradient>
        <linearGradient id={`${id}-pearl`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6ff" />
          <stop offset="0.45" stopColor="#c6ece4" />
          <stop offset="1" stopColor="#f3cde0" />
        </linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff6d8" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff6d8" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}-leaf`}>
          <path d={wedge(-HALF, HALF, INNER, OUTER)} />
        </clipPath>
        {PLEAT_EDGES.slice(0, -1).map((deg, i) => (
          <clipPath key={deg} id={`${id}-p${i}`}>
            <path d={wedge(deg - 0.35, deg + STEP + 0.35, INNER, OUTER)} />
          </clipPath>
        ))}
        {radii.map((r, i) => (
          <path key={r} id={`${id}-line${i}`} d={arc(-TEXT_SPAN / 2, TEXT_SPAN / 2, r)} />
        ))}

        {/* the whole painting, laid once and shown pleat by pleat */}
        <g id={`${id}-paint`}>
          <path d={wedge(-HALF - 1, HALF + 1, INNER, OUTER)} fill={`url(#${id}-paper)`} />
          <circle cx={sun[0]} cy={sun[1]} r="22" className="vc-wish-sun-glow" />
          <circle cx={sun[0]} cy={sun[1]} r="17" className="vc-wish-sun" />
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
          <g className="vc-wish-branch">
            <path d={`M${P(86, 98)} Q${P(74, 110)} ${P(70, 126)} T ${P(60, 144)}`} />
            <path d={`M${P(71, 121)} Q${P(76, 130)} ${P(79, 140)}`} className="is-thin" />
          </g>
          {blossom(pt(77, 110), 6)}
          {blossom(pt(69.5, 129), 5.2)}
          {blossom(pt(61, 143), 4.4)}
          {blossom(pt(79, 140), 3.6)}
          <g className="vc-wish-flecks">
            {FLECKS.map((f, i) => (
              <rect
                key={i}
                x={f.x - f.s / 2}
                y={f.y - f.s / 2}
                width={f.s}
                height={f.s}
                transform={`rotate(${f.turn} ${f.x} ${f.y})`}
              />
            ))}
          </g>
          <g className="vc-wish-lotus">
            {LOTUS.map((a) => (
              <path
                key={a}
                d={`M${P(a, INNER + 7)} Q${P(a + 3.5, INNER + 31)} ${P(a + 7, INNER + 7)}`}
              />
            ))}
          </g>
          <path d={arc(-HALF - 1, HALF + 1, OUTER - 12)} className="vc-wish-band" />
          <g className="vc-wish-clouds">
            {PLEAT_EDGES.slice(0, -1).map((deg) => (
              <path
                key={deg}
                d="M-6 1.5 C-6 -3 -1 -3.5 0 0 C1 3 5 2 4.5 -1 C4 -3 2 -2.6 2.2 -1"
                transform={`translate(${P(deg + STEP / 2, OUTER - 12)}) rotate(${deg + STEP / 2})`}
              />
            ))}
          </g>
          <path d={arc(-HALF - 1, HALF + 1, OUTER - 4)} className="vc-wish-gold" />
          <path d={arc(-HALF - 1, HALF + 1, OUTER - 20)} className="vc-wish-gold is-thin" />
          <path d={arc(-HALF - 1, HALF + 1, INNER + 6)} className="vc-wish-gold" />

          {/* the wish, brushed across the middle of the leaf */}
          {shown.map((line, i) => (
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
          <g className="vc-wish-seal" transform={`translate(${P(-57, 112)}) rotate(-10)`}>
            <rect x="-13" y="-13" width="26" height="26" rx="3" />
            <text y="-2" fontSize="8.6">
              CHÀNG
            </text>
            <text y="8.5" fontSize="8.6">
              SƠN
            </text>
          </g>
        </g>
      </defs>

      {/* pleats: each panel carries its rib and its strip of the painting, and turns about the rivet */}
      {PLEAT_EDGES.slice(0, -1).map((deg, i) => {
        const centre = deg + STEP / 2;
        const ribs = i === PLEATS - 1 ? [deg, deg + STEP] : [deg];
        return (
          <g
            key={deg}
            className="vc-wish-pleat"
            style={{ ['--vc-wish-a' as string]: centre } as CSSProperties}
          >
            {ribs.map((r) => {
              const [x, y] = pt(r, INNER + 6);
              return (
                <g key={r}>
                  <line x1="0" y1="0" x2={x} y2={y} className="vc-wish-rib" />
                  <line x1="0" y1="0" x2={x} y2={y} className="vc-wish-rib-lit" />
                </g>
              );
            })}
            <use href={`#${id}-paint`} clipPath={`url(#${id}-p${i})`} />
            <path
              d={wedge(deg, deg + STEP, INNER, OUTER)}
              className={i % 2 ? 'vc-wish-shade' : 'vc-wish-lit'}
            />
            <path d={wedge(centre, deg + STEP, INNER, OUTER)} className="vc-wish-crease" />
          </g>
        );
      })}

      {/* a glint of gilding that sweeps the open leaf */}
      <g clipPath={`url(#${id}-leaf)`} className="vc-wish-sheen">
        <rect x="-70" y="-240" width="70" height="360" fill={`url(#${id}-sheen)`} />
      </g>

      {/* lacquered guard sticks: gold inlay, mother-of-pearl, gilded tips */}
      {[-1, 1].map((side) => {
        const deg = side * (HALF + 1.6);
        const [x1, y1] = pt(deg, 10);
        const [x2, y2] = pt(deg, OUTER + 8);
        const [gx, gy] = pt(deg, OUTER + 3);
        return (
          <g
            key={side}
            className="vc-wish-pleat"
            style={{ ['--vc-wish-a' as string]: side * HALF } as CSSProperties}
          >
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={`url(#${id}-lacquer)`}
              className="vc-wish-guard"
            />
            <line x1={x1} y1={y1} x2={x2} y2={y2} className="vc-wish-inlay" />
            {[34, 60, 128, 170].map((r) => {
              const [x, y] = pt(deg, r);
              return (
                <ellipse
                  key={r}
                  cx={x}
                  cy={y}
                  rx="2.3"
                  ry="5"
                  transform={`rotate(${deg} ${x} ${y})`}
                  fill={`url(#${id}-pearl)`}
                  className="vc-wish-pearl"
                />
              );
            })}
            <circle cx={gx} cy={gy} r="5.5" fill={`url(#${id}-gold)`} />
          </g>
        );
      })}

      <circle r="10.5" fill={`url(#${id}-gold)`} className="vc-wish-rivet" />
      <circle r="3.4" className="vc-wish-rivet-dot" />
    </svg>
  );
}

/** Silk tassel with a jade bead. Its own layer (not inside the fan drawing) so its sway never
 * repaints the fan. Same viewBox as the fan, so it hangs from the rivet. */
function Tassel() {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      className="vc-wish-tassel"
      viewBox="-232 -230 464 340"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-silk`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d8432f" />
          <stop offset="1" stopColor="#761810" />
        </linearGradient>
        <radialGradient id={`${id}-gold`} cx="0.35" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#fff0b8" />
          <stop offset="0.55" stopColor="#e2b553" />
          <stop offset="1" stopColor="#9a6c22" />
        </radialGradient>
        <radialGradient id={`${id}-jade`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#d9f5e4" />
          <stop offset="0.5" stopColor="#4fae86" />
          <stop offset="1" stopColor="#1d5c45" />
        </radialGradient>
      </defs>
      <path d="M0 6 C 2 16 -2 24 0 33" className="vc-wish-cord" />
      <rect x="-4" y="32" width="8" height="4" rx="1" fill={`url(#${id}-gold)`} />
      <circle cy="43" r="6.8" fill={`url(#${id}-jade)`} />
      <rect x="-3.6" y="50" width="7.2" height="3" rx="1" fill={`url(#${id}-gold)`} />
      <circle cy="57" r="4.2" fill={`url(#${id}-silk)`} />
      <path d="M-5 60 L-9 104 Q0 108 9 104 L5 60Z" fill={`url(#${id}-silk)`} />
      <path d="M-3 63 L-5 102 M0 63 L0 104 M3 63 L5 102" className="vc-wish-strands" />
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

const prefersStill = () =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

export function VillageWish() {
  const root = useRef<HTMLElement>(null);
  const heaven = useRef<HTMLDivElement>(null);
  const fanBox = useRef<HTMLDivElement>(null);
  const flyer = useRef<HTMLDivElement>(null);
  const trail = useRef<(HTMLSpanElement | null)[]>([]);
  const timers = useRef<number[]>([]);
  const flights = useRef<Animation[]>([]);
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<Phase>(() => (prefersStill() ? 'idle' : 'shut'));
  const [live, setLive] = useState(false);
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState<string>();
  const [fresh, setFresh] = useState<string>();
  const [sent, setSent] = useState('');
  const clean = cleanWish(text);
  const busy = phase === 'wave' || phase === 'fly';

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const stopFlight = () => {
    flights.current.forEach((a) => a.cancel());
    flights.current = [];
  };

  useEffect(() => setWishes(readWishes()), []);
  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      flights.current.forEach((a) => a.cancel());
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

  // The fan waits folded and flicks open the first time it is well in view.
  useEffect(() => {
    if (phase !== 'shut') return;
    const el = fanBox.current;
    const flick = () => {
      setPhase('unfold');
      later(() => setPhase('idle'), UNFOLD_MS);
    };
    if (!el || typeof IntersectionObserver === 'undefined') return flick();
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        flick();
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [phase]);

  function land(wish: string) {
    const next = addWish(wishes, wish);
    setWishes(next);
    setFresh(next.at(-1)?.id);
    setText('');
    setSent('');
    // A fresh fan flicks open on the stage once the little one has taken its place in the sky.
    later(stopFlight, 0);
    setPhase('return');
    later(() => setPhase('idle'), UNFOLD_MS);
    later(() => setFresh(undefined), 1800);
    setStatus(
      'Quạt đã cưỡi gió lên đậu cạnh trăng. Chạm vào một chiếc quạt nhỏ để đọc lại lời chúc.',
    );
  }

  function fly(wish: string) {
    const sky = heaven.current?.getBoundingClientRect();
    const box = flyer.current;
    const fan = box?.getBoundingClientRect();
    if (!sky || !box || !fan) return land(wish);
    setPhase('fly');
    // Ride from where the fan stands to exactly where its little fan will rest.
    const spot = wishSpot(Math.min(wishes.length, 11));
    const dx = sky.left + (spot.x / 100) * sky.width - (fan.left + fan.width / 2);
    const dy = sky.top + (spot.y / 100) * sky.height - (fan.top + fan.height * 0.45);
    const frames = flightFrames(dx, dy, 70 / fan.width);
    const flight = box.animate(
      frames.map((f) => ({
        transform: `translate(${f.x}px, ${f.y}px) rotate(${f.turn}deg) scale(${f.scale})`,
        opacity: f.opacity,
      })),
      { duration: FLIGHT_MS, easing: 'linear', fill: 'forwards' },
    );
    // Gold dust follows the same path a beat behind, thinning out.
    const dust = trail.current.flatMap((el, j) =>
      el
        ? [
            el.animate(
              frames.map((f, i) => ({
                transform: `translate(${f.x}px, ${f.y}px) scale(${1 - j * 0.09})`,
                opacity: i < 2 ? 0 : f.opacity * (0.9 - j * 0.1),
              })),
              { duration: FLIGHT_MS, delay: 70 + j * 85, easing: 'linear', fill: 'both' },
            ),
          ]
        : [],
    );
    flights.current = [flight, ...dust];
    flight.onfinish = () => land(wish);
  }

  function release(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!clean || busy) return;
    const wish = clean;
    setSent(wish);
    setStatus('');
    setOpen(undefined);
    if (prefersStill() || typeof Element.prototype.animate !== 'function') return land(wish);
    setPhase('wave');
    later(() => fly(wish), WAVE_MS);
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
      className={cn('vc-moonyard vc-wish', live && 'is-live')}
      aria-labelledby="vc-wish-title"
    >
      <div className="vc-moonyard-sky" aria-hidden="true">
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
      <span className="vc-moonyard-mist" aria-hidden="true" />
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
            sub="viết lên lá quạt, phẩy ba nhịp, quạt cưỡi gió lên trăng"
          >
            <p className="vc-wish-lead">
              Mỗi chiếc quạt Chàng Sơn gói một lời gửi gắm. Viết một lời chúc lên lá quạt rồi phẩy:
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
              {phase === 'wave'
                ? 'Đang phẩy quạt…'
                : phase === 'fly'
                  ? 'Quạt đang bay…'
                  : 'Phẩy quạt gửi gió'}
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
            phase === 'shut' && 'is-shut',
            (phase === 'unfold' || phase === 'return') && 'is-unfold',
            phase === 'return' && 'is-return',
            busy && 'is-waving',
            phase === 'fly' && 'is-flying',
          )}
        >
          <svg
            className="vc-wish-winds"
            viewBox="-232 -230 464 340"
            aria-hidden="true"
            focusable="false"
          >
            {WINDS.map((d, i) => (
              <g key={i} style={{ ['--vc-wish-g' as string]: i } as CSSProperties}>
                <path d={d} pathLength={1} className="vc-wish-wind" />
                <path d={d} pathLength={1} className="vc-wish-wind is-echo" />
              </g>
            ))}
          </svg>
          <span className="vc-wish-petals" aria-hidden="true">
            {PETAL_STYLE.map((style, i) => (
              <span key={i} className="vc-wish-petal" style={style} />
            ))}
          </span>
          <span className="vc-wish-trail" aria-hidden="true">
            {Array.from({ length: TRAIL }, (_, j) => (
              <span
                key={j}
                ref={(el) => {
                  trail.current[j] = el;
                }}
                className="vc-wish-dust"
              />
            ))}
          </span>
          <div ref={flyer} className="vc-wish-flyer">
            <div className="vc-wish-swing">
              <Tassel />
              <PaintedFan text={busy ? sent : text} />
            </div>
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
      className="vc-moonyard-hills"
      viewBox="0 0 1600 400"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="vc-moonyard-hill-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4f9285" />
          <stop offset="1" stopColor="#1e4f4a" stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id="vc-moonyard-hill-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24594f" />
          <stop offset="1" stopColor="#0f2b27" />
        </linearGradient>
      </defs>
      <path
        d="M0 210Q120 110 240 170Q330 60 470 150Q560 90 660 140Q780 40 930 130Q1040 80 1140 150Q1260 50 1400 140Q1500 100 1600 160V400H0Z"
        fill="url(#vc-moonyard-hill-far)"
        opacity="0.5"
      />
      <path
        d="M0 300Q150 210 300 262Q420 180 560 250Q700 196 820 258Q960 170 1100 250Q1250 206 1380 268Q1500 236 1600 280V400H0Z"
        fill="url(#vc-moonyard-hill-near)"
        opacity="0.92"
      />
    </svg>
  );
}
