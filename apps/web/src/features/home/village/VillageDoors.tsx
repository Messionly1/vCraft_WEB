import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../shared/auth/AuthProvider';
import { cn } from '../../../shared/ui';
import { BrushHeading, NightSparks, TileRoof, TornEdge } from './villageArt';
import { doorsFor, type DoorGlyph } from './villageData';

// SCR-01 closing scene: the village gate (tam quan) under the full moon. Its three arches are the three
// paths through the site for the person looking; the middle, tallest arch is the main one. Lacquered,
// gold-studded doors swing open on hover / focus, or once by themselves on touch screens.

function Glyph({ name }: { name: DoorGlyph }) {
  const common = {
    viewBox: '0 0 64 64',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.4,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
    className: 'vc-gate-glyph',
  };
  switch (name) {
    case 'lane':
      return (
        <svg {...common}>
          <path d="M8 26 C 18 24 24 16 32 15 C 40 16 46 24 56 26" />
          <path d="M14 26 v26 M50 26 v26 M8 52 h48" />
          <path d="M24 52 V36 a8 8 0 0 1 16 0 V52" />
          <path d="M32 6 v5" />
          <ellipse cx="54" cy="34" rx="3" ry="4" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'scroll':
      return (
        <svg {...common}>
          <path d="M16 10 h32 v44 H16 Z" />
          <path d="M12 10 h40 M12 54 h40" />
          <path d="M22 20 h20 M22 27 h20 M22 34 h12" />
          <circle cx="40" cy="44" r="5" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'bench':
      return (
        <svg {...common}>
          <path d="M10 34 C 10 20 20 10 32 10 C 44 10 54 20 54 34 Z" />
          <path d="M32 34 L 18 16 M32 34 L 32 10 M32 34 L 46 16" />
          <path d="M6 42 h52 M12 42 v12 M52 42 v12" />
        </svg>
      );
    case 'ledger':
      return (
        <svg {...common}>
          <path d="M12 12 h18 a4 4 0 0 1 4 4 v38 a4 4 0 0 0 -4 -4 H12 Z" />
          <path d="M52 12 H38 a4 4 0 0 0 -4 4 v38 a4 4 0 0 1 4 -4 h14 Z" />
          <path d="M17 22 h10 M17 29 h10 M39 22 h8 M39 29 h8" />
        </svg>
      );
    case 'seal':
      return (
        <svg {...common}>
          <rect x="12" y="10" width="40" height="44" rx="2" />
          <path d="M18 20 h28 M18 27 h20" />
          <circle cx="40" cy="42" r="7" fill="currentColor" stroke="none" />
        </svg>
      );
  }
}

/** The short word brushed on the board over each arch. */
const BOARDS: Record<string, string> = {
  wander: 'Dạo làng',
  order: 'Đặt quạt',
  track: 'Đơn của tôi',
  board: 'Sàn đơn',
  workshop: 'Vào xưởng',
  admin: 'Quản trị',
  join: 'Mở xưởng',
};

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

export function VillageDoors() {
  const { user } = useAuth();
  const doors = doorsFor(user?.role);
  const row = useRef<HTMLUListElement>(null);
  const [swung, setSwung] = useState(false);

  useEffect(() => {
    const el = row.current;
    // Hover opens doors with a mouse; without hover the doors swing open once when the row is in view.
    if (!el || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia?.('(hover: hover)').matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSwung(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className="vc-gate" aria-labelledby="vc-gate-title">
      <div className="vc-gate-sky" aria-hidden="true">
        <span className="vc-gate-moon" />
        <span className="vc-night-stars" />
      </div>
      <Hills />
      <span className="vc-gate-mist" aria-hidden="true" />
      <NightSparks mode="fireflies" />

      <div className="relative mx-auto w-full max-w-page px-4 pb-28 pt-16 sm:px-6 sm:pb-36 sm:pt-24">
        <BrushHeading
          id="vc-gate-title"
          kicker="Ba lối vào làng"
          title="Cổng làng"
          sub="bạn đến làng để làm gì?"
          center
        />
        <ul ref={row} className={cn('vc-gate-row', swung && 'is-swung')}>
          {doors.map((door, index) => (
            <li key={door.key} className={cn('vc-gate-lot', index === 1 && 'is-main')}>
              <Link to={door.to} className="vc-gate-arch">
                <span className="vc-gate-build" aria-hidden="true">
                  <TileRoof className="vc-gate-roof" rim="#e9d9a8" />
                  <span className="vc-gate-board">{BOARDS[door.key] ?? door.title}</span>
                  <span className="vc-gate-opening">
                    <span className="vc-gate-inside">
                      <Glyph name={door.glyph} />
                    </span>
                    <span className="vc-gate-leaf is-left">
                      <span className="vc-gate-ring" />
                    </span>
                    <span className="vc-gate-leaf is-right">
                      <span className="vc-gate-ring" />
                    </span>
                  </span>
                  <span className="vc-gate-beam" />
                </span>
                <span className="vc-gate-text">
                  <span className="vc-gate-title">{door.title}</span>
                  <span className="vc-gate-lead">{door.lead}</span>
                  <span className="vc-gate-cta">
                    {door.cta} <span aria-hidden="true">→</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <TornEdge side="bottom" className="text-paper" />
    </section>
  );
}
