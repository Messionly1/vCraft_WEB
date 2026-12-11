// Lớp giờ và mùa trên phông của dải chủ đề (05-ui-spec §2.5): sắc trời theo giờ Việt Nam, Tết thì
// cành đào và hoa rơi, Trung thu thì đèn ông sao đung đưa. Chỉ trang trí.
import { useMemo, useState } from 'react';
import { villageSeason, type Festival } from '../../lib/villageSeason';
import { seeded } from './random';

/** Phase and festival, read once when the band mounts (changing mid-visit would only distract). */
export function useVillageSeason() {
  const [season] = useState(() => villageSeason());
  return season;
}

function Blossoms() {
  const flowers = useMemo(() => {
    const rand = seeded(17);
    return Array.from({ length: 18 }, () => ({
      left: rand() * 100,
      delay: -rand() * 12,
      duration: 9 + rand() * 7,
      size: 9 + rand() * 7,
      drift: (rand() - 0.5) * 140,
    }));
  }, []);
  return (
    <div className="vc-th-air" aria-hidden="true">
      {flowers.map((f, i) => (
        <span
          key={i}
          className="vc-th-blossom"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            animationDelay: `${f.delay}s`,
            animationDuration: `${f.duration}s`,
            ['--drift' as string]: `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

function PeachBranch() {
  return (
    <svg viewBox="0 0 360 200" className="vc-th-peach" aria-hidden="true">
      <path
        d="M360 20 C 300 30 250 60 200 70 C 160 78 120 100 80 130 M250 58 C 240 90 250 120 236 150 M170 76 C 150 60 130 40 100 34"
        stroke="#3b2418"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
      {[
        [300, 30],
        [260, 52],
        [214, 68],
        [176, 74],
        [128, 102],
        [92, 124],
        [246, 96],
        [240, 140],
        [140, 46],
        [106, 36],
        [330, 22],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${i * 33})`}>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse
              key={a}
              cx="0"
              cy="-6"
              rx="4.6"
              ry="6.4"
              fill="#f59ab4"
              transform={`rotate(${a})`}
            />
          ))}
          <circle r="2.6" fill="#c2185b" />
        </g>
      ))}
    </svg>
  );
}

function StarLantern({ x, delay, hue }: { x: string; delay: number; hue: string }) {
  const star = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 9 : 22;
    const a = ((i * 36 - 90) * Math.PI) / 180;
    return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  return (
    <svg
      viewBox="-30 -90 60 130"
      className="vc-th-starlamp"
      style={{ left: x, animationDelay: `${delay}s` }}
      aria-hidden="true"
    >
      <path d="M0 -90 V-24" stroke="#3a2412" strokeWidth="1.4" />
      <circle r="30" fill={hue} opacity="0.22" />
      <polygon points={star} fill={hue} stroke="#7a1d12" strokeWidth="1.6" />
      <polygon
        points={star}
        fill="none"
        stroke="#fff3c4"
        strokeWidth="0.8"
        transform="scale(0.55)"
      />
      <path d="M-3 22 L 0 38 L 3 22Z" fill="#f6cf5a" />
    </svg>
  );
}

export function SeasonLayer({ phase, festival }: { phase: string; festival: Festival }) {
  return (
    <>
      <div className={`vc-th-time is-${phase}`} aria-hidden="true" />
      {festival === 'tet' && <PeachBranch />}
      {festival === 'trungthu' && (
        <div className="vc-th-starlamps" aria-hidden="true">
          <StarLantern x="58%" delay={0} hue="#e9322b" />
          <StarLantern x="70%" delay={0.8} hue="#f2b705" />
          <StarLantern x="82%" delay={1.6} hue="#e9322b" />
        </div>
      )}
    </>
  );
}

export function SeasonAir({ festival }: { festival: Festival }) {
  return festival === 'tet' ? <Blossoms /> : null;
}
