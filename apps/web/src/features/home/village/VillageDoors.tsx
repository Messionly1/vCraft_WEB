import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../shared/auth/AuthProvider';
import { cn } from '../../../shared/ui';
import { doorsFor, type DoorGlyph } from './villageData';

// SCR-01 closing scene: three wooden doors, one per path through the site for the person looking.
// Pointer devices open a door on hover / focus; touch screens open all three once the row scrolls in.

function Glyph({ name }: { name: DoorGlyph }) {
  const common = {
    viewBox: '0 0 64 64',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.4,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: 'vc-door-glyph',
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
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className="vc-doors" aria-labelledby="vc-doors-title">
      <div className="mx-auto w-full max-w-page px-4 sm:px-6">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-brand-dark sm:text-sm">
          Ba lối vào làng
        </p>
        <h2
          id="vc-doors-title"
          className="mt-2 text-center font-display text-3xl font-semibold text-ink sm:text-4xl"
        >
          Bạn đến làng để làm gì?
        </h2>
        <ul ref={row} className={cn('vc-doors-row', swung && 'is-swung')}>
          {doors.map((door) => (
            <li key={door.key}>
              <Link to={door.to} className="vc-door">
                <span className="vc-door-frame" aria-hidden="true">
                  <span className="vc-door-inside">
                    <Glyph name={door.glyph} />
                  </span>
                  <span className="vc-door-leaf is-left">
                    <span className="vc-door-ring" />
                  </span>
                  <span className="vc-door-leaf is-right">
                    <span className="vc-door-ring" />
                  </span>
                </span>
                <span className="vc-door-sign">
                  <span className="vc-door-title">{door.title}</span>
                  <span className="vc-door-lead">{door.lead}</span>
                  <span className="vc-door-cta">
                    {door.cta} <span aria-hidden="true">→</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
