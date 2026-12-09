import { useId } from 'react';
import { buildState, mixColour } from './build';
import { Painting } from './FanArt';
import { R_INNER, R_OUTER, SPAN, clamp01, panelAngle, panelWidth, sectorPath } from './geometry';

const SLATS = 15;
const W = panelWidth(SLATS);
const STICK_TOP = R_OUTER - 14;

const GREEN = '#7C8B48';
const TAN = '#D3AC72';
const ACCENT = '#B3261E';

/**
 * The fan of "Chín công đoạn", drawn from scroll progress (0 … 9): a bamboo culm splits into slats,
 * the slats dry, gather into a frame, get paper, a painting, guard sticks, a test fold and a stamp.
 */
export function BuildingFan({ progress }: { progress: number }) {
  const uid = useId();
  const s = buildState(progress);
  const open = s.frame * s.open;
  const leafR = R_INNER + (R_OUTER - R_INNER) * s.paper;
  const halfTop = 5 - 1.8 * s.split;
  const halfBottom = halfTop + (2.2 - halfTop) * s.frame;
  const spacing = 9.5 + 5 * s.split;
  const slatColour = mixColour(GREEN, TAN, s.dry);
  const edge = (SPAN / 2) * open + (W / 2) * (1 - open);

  return (
    <svg viewBox="-445 -440 890 560" className="h-auto w-full" aria-hidden="true">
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
          x1="-70"
          x2="70"
          y1="0"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#5E6B33" />
          <stop offset="0.45" stopColor="#97A862" />
          <stop offset="1" stopColor="#4F5A2A" />
        </linearGradient>
        <radialGradient id={`${uid}-glow`} cx="0" cy="-200" r="420" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#D3AC72" stopOpacity="0.35" />
          <stop offset="1" stopColor="#D3AC72" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${uid}-wedge`}>
          <path d={sectorPath(-W / 2 - 0.25, W / 2 + 0.25, R_INNER, leafR)} />
        </clipPath>
        <Painting id={`${uid}-art`} />
      </defs>

      {/* Before the first step: a faint outline of the fan to come */}
      <path
        d={sectorPath(-SPAN / 2, SPAN / 2)}
        fill="none"
        stroke="#FCF9F2"
        strokeOpacity={0.18 * (1 - s.culm)}
        strokeDasharray="6 8"
      />

      {s.done > 0 && (
        <circle cx="0" cy="-200" r="420" fill={`url(#${uid}-glow)`} opacity={s.done} />
      )}

      {/* 1 · bamboo culm */}
      {s.culm > 0 && s.split < 1 && (
        <g opacity={s.culm * (1 - s.split)} transform={`translate(0 ${(1 - s.culm) * 30})`}>
          <rect
            x={-((SLATS * spacing) / 2)}
            y={-STICK_TOP}
            width={SLATS * spacing}
            height={STICK_TOP - 18}
            rx="16"
            fill={`url(#${uid}-culm)`}
          />
          {[-330, -220, -110].map((y) => (
            <rect
              key={y}
              x={-((SLATS * spacing) / 2) - 3}
              y={y}
              width={SLATS * spacing + 6}
              height="7"
              rx="3"
              fill="#4A5527"
            />
          ))}
        </g>
      )}

      {/* 2–4 · slats: split from the culm, dry, then gather round the pivot */}
      {s.split > 0 &&
        Array.from({ length: SLATS }, (_, i) => {
          const x = (i - (SLATS - 1) / 2) * spacing * (1 - s.frame);
          return (
            <polygon
              key={i}
              points={`${-halfBottom},-18 ${halfBottom},-18 ${halfTop},${-STICK_TOP} ${-halfTop},${-STICK_TOP}`}
              fill={slatColour}
              stroke="#6E4622"
              strokeOpacity={0.6}
              strokeWidth="0.8"
              opacity={Math.min(1, s.split * 4)}
              transform={`rotate(${panelAngle(i, SLATS) * open}) translate(${x} 0)`}
            />
          );
        })}

      {/* 5–6 · paper grows over the frame, then the painting */}
      {s.paper > 0 &&
        Array.from({ length: SLATS }, (_, i) => {
          const final = panelAngle(i, SLATS);
          return (
            <g key={i} transform={`rotate(${final * open})`} opacity={Math.min(1, s.paper * 2.5)}>
              <path d={sectorPath(-W / 2, W / 2, R_INNER, leafR)} fill={`url(#${uid}-art-paper)`} />
              {s.paint > 0 && (
                <g clipPath={`url(#${uid}-wedge)`} opacity={s.paint}>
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

      {/* 7 · guard sticks and tassel */}
      {s.finish > 0 && (
        <g opacity={s.finish}>
          {[-edge, edge].map((angle) => (
            <polygon
              key={angle < 0 ? 'l' : 'r'}
              points={`-4,-14 4,-14 7,${-R_OUTER - 6} -7,${-R_OUTER - 6}`}
              fill="#6E4622"
              stroke="#3A2412"
              strokeWidth="1"
              transform={`rotate(${angle})`}
            />
          ))}
          <path d="M0 10C-5 32 6 44 0 62" stroke={ACCENT} strokeWidth="3" fill="none" />
          <circle cx="0" cy="64" r="6" fill={ACCENT} />
          <path d="M-6 68H6L11 102H-11Z" fill={ACCENT} />
        </g>
      )}

      {/* 4 · rivet (đinh quạt) */}
      {s.frame > 0.5 && (
        <g opacity={clamp01((s.frame - 0.5) * 2)}>
          <circle cx="0" cy="0" r="12" fill="#3A2412" stroke="#D3AC72" strokeWidth="2.5" />
          <circle cx="0" cy="0" r="4" fill="#D3AC72" />
        </g>
      )}

      {/* 9 · finished stamp */}
      {s.done > 0 && (
        <g
          transform={`translate(290 50) rotate(-10) scale(${1.5 - 0.5 * s.done})`}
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
