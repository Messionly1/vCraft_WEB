import { useId } from 'react';
import { buildState, mixColour } from './build';
import { Painting } from './FanArt';
import {
  R_INNER,
  R_OUTER,
  SPAN,
  clamp01,
  panelAngle,
  panelWidth,
  polar,
  sectorPath,
} from './geometry';

const SLATS = 15;
const W = panelWidth(SLATS);
const STICK_TOP = R_OUTER - 14;

const GREEN = '#7C8B48';
const TAN = '#D3AC72';
const DYE = '#9E3B2B';
const ACCENT = '#B3261E';
const GOLD = '#E4CBA0';

/** Rises 0 → 1 → 0 while `t` goes 0 → 1: for things that only show during their step. */
const pulse = (t: number) => Math.sin(Math.PI * clamp01(t));
const easeOutBack = (t: number) => {
  const c = 1.9;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

// Wood shavings flying off the knife (step 2): start point on the culm, direction, curl.
const SHAVINGS = [
  [-30, -330, -1, -0.6, 20],
  [25, -300, 1, -0.4, -30],
  [-35, -250, -1, -0.1, 40],
  [30, -210, 1, 0.1, -10],
  [-28, -170, -1, 0.3, 60],
  [32, -140, 1, 0.5, 25],
  [-20, -110, -1, 0.7, -45],
  [22, -90, 1, 0.9, 15],
  [-34, -300, -1, -0.9, -60],
  [34, -260, 1, -0.7, 50],
] as const;

// Sparks when the pivot hole is drilled (step 4).
const SPARKS = Array.from({ length: 9 }, (_, i) => (i * 360) / 9 + 12);

// Twinkles round the finished fan (step 9): angle, radius, size.
const TWINKLES = [
  [-74, 440, 1],
  [-40, 455, 0.7],
  [0, 475, 1.2],
  [40, 452, 0.8],
  [74, 438, 1],
  [-60, 300, 0.6],
  [60, 310, 0.7],
] as const;

/**
 * The fan of "Chín công đoạn", drawn from scroll progress (0 … 9): a bamboo culm grows and is split
 * into slats (a knife, flying shavings), the slats dry in the sun and some are dyed, gather into a
 * frame round a drilled and riveted pivot, paper is glued on, the painting is brushed on leaf by
 * leaf, guard sticks and a swinging tassel are added, it is test-folded and finally stamped.
 */
export function BuildingFan({ progress }: { progress: number }) {
  const uid = useId();
  const s = buildState(progress);
  const open = s.frame * s.open;
  const leafR = R_INNER + (R_OUTER - R_INNER) * s.paper;
  const halfTop = 6.5 - 2.3 * s.split;
  const halfBottom = halfTop + (2.6 - halfTop) * s.frame;
  const spacing = 11 + 5 * s.split;
  const edge = (SPAN / 2) * open + (W / 2) * (1 - open);
  const culmWidth = SLATS * spacing;
  // Step 4: the rivet drops in and bounces once the slats have gathered.
  const rivet = clamp01((s.frame - 0.55) / 0.45);
  // Step 6: the brush moves across the fan from left to right.
  const brushAt = (-SPAN / 2 + SPAN * s.paint) * open;
  // Step 7: the tassel swings, then settles.
  const sway = 16 * Math.sin(s.finish * Math.PI * 3) * (1 - 0.7 * s.finish);

  return (
    <svg viewBox="-470 -520 940 680" className="h-auto w-full" aria-hidden="true">
      <defs>
        <radialGradient
          id={`${uid}-art-paper`}
          cx="0"
          cy="0"
          r={R_OUTER}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0.35" stopColor="#F7EEDB" />
          <stop offset="1" stopColor="#E9D5AE" />
        </radialGradient>
        <linearGradient
          id={`${uid}-culm`}
          x1="-90"
          x2="90"
          y1="0"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#5E6B33" />
          <stop offset="0.45" stopColor="#A3B46C" />
          <stop offset="1" stopColor="#4F5A2A" />
        </linearGradient>
        <radialGradient id={`${uid}-glow`} cx="0" cy="-200" r="460" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#D3AC72" stopOpacity="0.4" />
          <stop offset="1" stopColor="#D3AC72" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-sun`}>
          <stop offset="0" stopColor="#F2E6CF" />
          <stop offset="0.5" stopColor="#E4CBA0" />
          <stop offset="1" stopColor="#C1904F" stopOpacity="0" />
        </radialGradient>
        {/* Woven bamboo mat the fan is made on */}
        <pattern
          id={`${uid}-mat`}
          width="28"
          height="28"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="14" height="28" fill="#D3AC72" />
          <rect x="14" width="14" height="14" fill="#A8733A" />
          <rect x="14" y="14" width="14" height="14" fill="#C1904F" />
        </pattern>
        <radialGradient
          id={`${uid}-mat-fade`}
          cx="0"
          cy="-150"
          r="470"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0.55" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <mask id={`${uid}-mat-mask`}>
          <circle cx="0" cy="-150" r="470" fill={`url(#${uid}-mat-fade)`} />
        </mask>
        <clipPath id={`${uid}-wedge`}>
          <path d={sectorPath(-W / 2 - 0.25, W / 2 + 0.25, R_INNER, leafR)} />
        </clipPath>
        <Painting id={`${uid}-art`} />
      </defs>

      {/* The mat, always there, very faint */}
      <rect
        x="-470"
        y="-620"
        width="940"
        height="940"
        fill={`url(#${uid}-mat)`}
        mask={`url(#${uid}-mat-mask)`}
        opacity="0.07"
      />

      {/* Before the first step: a faint outline of the fan to come */}
      <path
        d={sectorPath(-SPAN / 2, SPAN / 2)}
        fill="none"
        stroke="#FCF9F2"
        strokeOpacity={0.2 * (1 - s.culm)}
        strokeDasharray="6 8"
      />

      {s.done > 0 && (
        <circle cx="0" cy="-200" r="460" fill={`url(#${uid}-glow)`} opacity={s.done} />
      )}

      {/* 3 · the sun the slats dry under */}
      {s.dry > 0 && s.frame < 1 && (
        <g
          transform={`translate(300 -400) rotate(${s.dry * 120})`}
          opacity={Math.min(1, s.dry * 3) * (1 - s.frame)}
        >
          <circle r="110" fill={`url(#${uid}-sun)`} />
          {Array.from({ length: 12 }, (_, i) => (
            <rect
              key={i}
              x="62"
              y="-3"
              width="34"
              height="6"
              rx="3"
              fill={GOLD}
              opacity="0.8"
              transform={`rotate(${i * 30})`}
            />
          ))}
          <circle r="46" fill="#F2E6CF" />
        </g>
      )}

      {/* Shadow on the mat */}
      <ellipse
        cx="0"
        cy="22"
        rx={60 + 300 * open}
        ry="14"
        fill="#000000"
        opacity={0.25 * Math.max(s.culm, s.frame)}
      />

      {/* 1 · bamboo culm grows up from the mat */}
      {s.culm > 0 && s.split < 1 && (
        <g opacity={1 - s.split} transform={`translate(0 -18) scale(1 ${s.culm}) translate(0 18)`}>
          <rect
            x={-culmWidth / 2}
            y={-STICK_TOP}
            width={culmWidth}
            height={STICK_TOP - 18}
            rx="18"
            fill={`url(#${uid}-culm)`}
          />
          {/* Nodes */}
          {[-330, -220, -110].map((y) => (
            <rect
              key={y}
              x={-culmWidth / 2 - 4}
              y={y}
              width={culmWidth + 8}
              height="9"
              rx="4"
              fill="#4A5527"
            />
          ))}
          {/* Light down the culm */}
          <rect
            x={-culmWidth / 2 + 22}
            y={-STICK_TOP + 14}
            width="10"
            height={STICK_TOP - 46}
            rx="5"
            fill="#FFFFFF"
            opacity="0.18"
          />
        </g>
      )}
      {/* Bamboo leaves on top of the culm, falling when it is split */}
      {s.culm > 0.6 && s.split < 1 && (
        <g
          opacity={clamp01((s.culm - 0.6) * 2.5) * (1 - s.split)}
          transform={`translate(${s.split * 60} ${s.split * 260}) rotate(${s.split * 50} 0 ${-STICK_TOP})`}
        >
          {(
            [
              [-35, 0.9],
              [10, 1.1],
              [50, 0.8],
            ] as const
          ).map(([angle, k]) => (
            <path
              key={angle}
              d="M0 0C18 -12 52 -14 84 -4C52 6 18 6 0 0Z"
              fill="#6F7F3A"
              transform={`translate(0 ${-STICK_TOP + 4}) rotate(${-90 + angle}) scale(${k})`}
            />
          ))}
        </g>
      )}

      {/* 2 · the knife splitting the culm, and shavings flying off */}
      {s.split > 0 && s.split < 1 && (
        <g opacity={pulse(s.split)}>
          <g
            transform={`translate(${culmWidth / 2 + 8} ${-STICK_TOP + (STICK_TOP - 40) * s.split})`}
          >
            <path d="M0 -6L120 -14L128 0L120 10L0 6Z" fill="#C9CCD1" stroke="#6B6F75" />
            <rect x="128" y="-9" width="70" height="18" rx="6" fill="#6E4622" />
          </g>
          {SHAVINGS.map(([x, y, dx, dy, curl], i) => {
            const t = clamp01(s.split * 1.6 - i * 0.05);
            return (
              <path
                key={i}
                d="M0 0C10 -8 22 -4 20 6C18 14 6 12 8 4"
                fill="none"
                stroke={mixColour(GREEN, TAN, 0.6)}
                strokeWidth="3"
                strokeLinecap="round"
                opacity={pulse(t)}
                transform={`translate(${x + dx * 140 * t} ${y + dy * 120 * t + 90 * t * t}) rotate(${curl + 360 * t})`}
              />
            );
          })}
        </g>
      )}

      {/* 2–4 · slats: split from the culm, dry (some are dyed), then gather round the pivot */}
      {s.split > 0 &&
        Array.from({ length: SLATS }, (_, i) => {
          const x = (i - (SLATS - 1) / 2) * spacing * (1 - s.frame);
          const dried = mixColour(GREEN, TAN, s.dry);
          const colour = i % 4 === 1 ? mixColour(dried, DYE, s.dry * 0.85) : dried;
          return (
            <polygon
              key={i}
              points={`${-halfBottom},-18 ${halfBottom},-18 ${halfTop},${-STICK_TOP} ${-halfTop},${-STICK_TOP}`}
              fill={colour}
              stroke="#6E4622"
              strokeOpacity={0.6}
              strokeWidth="0.8"
              opacity={Math.min(1, s.split * 4)}
              transform={`rotate(${panelAngle(i, SLATS) * open}) translate(${x} 0)`}
            />
          );
        })}

      {/* 5–6 · paper grows over the frame, then the painting is brushed on leaf by leaf */}
      {s.paper > 0 &&
        Array.from({ length: SLATS }, (_, i) => {
          const final = panelAngle(i, SLATS);
          const painted = clamp01(s.paint * (SLATS + 3) - i * 1.1);
          return (
            <g key={i} transform={`rotate(${final * open})`} opacity={Math.min(1, s.paper * 2.5)}>
              <path d={sectorPath(-W / 2, W / 2, R_INNER, leafR)} fill={`url(#${uid}-art-paper)`} />
              {painted > 0 && (
                <g clipPath={`url(#${uid}-wedge)`} opacity={painted}>
                  <use href={`#${uid}-art`} transform={`rotate(${-final})`} />
                </g>
              )}
              <path d={sectorPath(-W / 2, 0, R_INNER, leafR)} fill="#FFFFFF" opacity="0.1" />
              <path d={sectorPath(0, W / 2, R_INNER, leafR)} fill="#5A3A1A" opacity="0.1" />
              <path
                d={sectorPath(-W / 2, W / 2, R_INNER, leafR)}
                fill="none"
                stroke="#6E4622"
                strokeOpacity="0.35"
                strokeWidth="1.1"
              />
            </g>
          );
        })}

      {/* 5 · wet glue shining at the edge of the paper as it spreads */}
      {s.paper > 0 && s.paper < 1 && (
        <path
          d={sectorPath(-(SPAN / 2) * open, (SPAN / 2) * open, leafR - 6, leafR)}
          fill="#FFFFFF"
          opacity={0.45 * pulse(s.paper)}
        />
      )}

      {/* 6 · the brush */}
      {s.paint > 0 && s.paint < 1 && (
        <g
          opacity={pulse(s.paint)}
          transform={`rotate(${brushAt}) translate(0 -300) rotate(${-brushAt + 30})`}
        >
          <rect x="-5" y="-150" width="10" height="130" rx="5" fill="#6E4622" />
          <rect x="-7" y="-26" width="14" height="14" rx="2" fill="#D3AC72" />
          <path d="M-7 -12C-8 6 -2 18 0 26C2 18 8 6 7 -12Z" fill="#2B2118" />
        </g>
      )}

      {/* 7 · guard sticks and a swinging tassel */}
      {s.finish > 0 && (
        <g opacity={s.finish}>
          {[-edge, edge].map((angle) => (
            <polygon
              key={angle < 0 ? 'l' : 'r'}
              points={`-5,-14 5,-14 8,${-R_OUTER - 8} -8,${-R_OUTER - 8}`}
              fill="#6E4622"
              stroke="#3A2412"
              strokeWidth="1"
              transform={`rotate(${angle})`}
            />
          ))}
          <g transform={`rotate(${sway})`}>
            <path d="M0 10C-5 32 6 44 0 62" stroke={ACCENT} strokeWidth="3.5" fill="none" />
            <circle cx="0" cy="64" r="7" fill={ACCENT} />
            <path d="M-7 68H7L13 112H-13Z" fill={ACCENT} />
            <path d="M-4 72V110M0 72V112M4 72V110" stroke="#8C1C16" strokeWidth="1.2" />
          </g>
        </g>
      )}

      {/* 4 · sparks while the pivot hole is drilled */}
      {s.frame > 0.25 && s.frame < 0.75 && (
        <g opacity={pulse((s.frame - 0.25) * 2)}>
          {SPARKS.map((angle, i) => {
            const t = clamp01((s.frame - 0.25) * 2);
            const [x1, y1] = polar(10 + 40 * t, angle);
            const [x2, y2] = polar(24 + 60 * t, angle);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={GOLD}
                strokeWidth="3"
                strokeLinecap="round"
              />
            );
          })}
        </g>
      )}

      {/* 4 · rivet (đinh quạt) drops in and bounces */}
      {rivet > 0 && (
        <g
          opacity={clamp01(rivet * 3)}
          transform={`translate(0 ${-70 * (1 - easeOutBack(rivet))})`}
        >
          <circle cx="0" cy="0" r="14" fill="#3A2412" stroke="#D3AC72" strokeWidth="3" />
          <circle cx="0" cy="0" r="5" fill="#D3AC72" />
        </g>
      )}

      {/* 9 · twinkles and the finished stamp */}
      {s.done > 0 &&
        TWINKLES.map(([angle, r, k], i) => {
          const [x, y] = polar(r, angle);
          const t = clamp01(s.done * 1.4 - i * 0.06);
          return (
            <path
              key={i}
              d="M0 -14L3 -3L14 0L3 3L0 14L-3 3L-14 0L-3 -3Z"
              fill="#F2E6CF"
              opacity={t * 0.9}
              transform={`translate(${x} ${y}) scale(${k * (0.4 + 0.6 * t)}) rotate(${45 * t})`}
            />
          );
        })}
      {s.done > 0 && (
        <g
          transform={`translate(300 60) rotate(-10) scale(${1.5 - 0.5 * s.done})`}
          opacity={s.done}
        >
          <rect
            x="-118"
            y="-30"
            width="236"
            height="60"
            rx="6"
            fill="none"
            stroke={ACCENT}
            strokeWidth="4"
          />
          <text
            y="11"
            textAnchor="middle"
            fontSize="28"
            fontWeight="700"
            fill={ACCENT}
            letterSpacing="2"
          >
            HOÀN THÀNH
          </text>
        </g>
      )}
    </svg>
  );
}
