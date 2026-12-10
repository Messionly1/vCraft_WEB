import { memo } from 'react';
import { CHAPTERS } from './chapters';
import { R_INNER, R_OUTER, SPAN, clamp01, panelAngle, panelWidth, sectorPath } from './geometry';

export const PANELS = CHAPTERS.length * 3;
const W = panelWidth(PANELS);

// Colours follow the design tokens (tailwind.config.ts): ink, paper, brand (tre), accent (sơn son).
const INK = '#2B2118';
const PAPER = '#FCF9F2';
const ACCENT = '#B3261E';

/** The painting on the leaf, drawn once in the open-fan frame and reused by every fold. */
export const Painting = memo(function Painting({ id }: { id: string }) {
  const leaves = [
    [-300, -120, -35],
    [-290, -150, 20],
    [-318, -185, -50],
    [-262, -205, 15],
    [-300, -238, -25],
    [-246, -262, 35],
    [-275, -292, -10],
    [-215, -150, 40],
  ];
  return (
    <g id={id}>
      <path
        d={sectorPath(-SPAN / 2 - 2, SPAN / 2 + 2, R_INNER - 2, R_OUTER + 2)}
        fill={`url(#${id}-paper)`}
      />
      {/* Sun and mountains: ink wash in the centre of the leaf, fading out towards the sticks */}
      <linearGradient
        id={`${id}-fade`}
        x1="0"
        y1="-300"
        x2="0"
        y2="-118"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0.6" stopColor={INK} />
        <stop offset="1" stopColor={INK} stopOpacity="0" />
      </linearGradient>
      <circle cx="118" cy="-322" r="34" fill={ACCENT} opacity="0.82" />
      <path
        d="M-340 -175Q-265 -268-190 -205Q-118 -305-36 -214Q34 -286 104 -208Q172 -258 252 -182Q312 -220 370 -150L370 -120L-340 -120Z"
        fill={`url(#${id}-fade)`}
        opacity="0.13"
      />
      <path
        d="M-262 -150Q-186 -222-112 -160Q-44 -238 40 -152Q118 -196 206 -142L206 -112L-262 -112Z"
        fill={`url(#${id}-fade)`}
        opacity="0.24"
      />
      {/* Birds */}
      <g stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.55">
        <path d="M-60 -352q8 -7 14 0q6 -7 14 0" />
        <path d="M-22 -372q6 -5 10 0q5 -5 10 0" />
        <path d="M-96 -330q5 -4 9 0q4 -4 9 0" />
      </g>
      {/* Bamboo on the left */}
      <g stroke={INK} strokeLinecap="round" fill="none" opacity="0.6">
        <path d="M-345 -60Q-318 -200-262 -340" strokeWidth="6" />
        <path d="M-310 -40Q-298 -150-240 -250" strokeWidth="4" />
      </g>
      <g fill={INK} opacity="0.62">
        {leaves.map(([x, y, r]) => (
          <path
            key={`${x}${y}`}
            d="M0 0Q16 -6 46 0Q16 6 0 0Z"
            transform={`translate(${x} ${y}) rotate(${r})`}
          />
        ))}
      </g>
      {/* Calligraphy and seal on the right, following the arc */}
      <text
        transform="rotate(48) translate(0 -296)"
        textAnchor="middle"
        fontFamily="Lora, Georgia, serif"
        fontStyle="italic"
        fontSize="32"
        fill={INK}
        opacity="0.8"
      >
        Chàng Sơn
      </text>
      <g transform="rotate(68) translate(0 -300)">
        <rect x="-14" y="-14" width="28" height="28" rx="3" fill={ACCENT} />
        <text y="5" textAnchor="middle" fontSize="13" fontWeight="700" fill={PAPER}>
          vC
        </text>
      </g>
    </g>
  );
});

export interface FanArtProps {
  /** 0 = folded, 1 = fully open. */
  open: number;
  /** Highlighted chapter, -1 for none. */
  active: number;
  /** Prefix for SVG ids (unique per instance). */
  uid: string;
}

/** The fan drawing only; all interaction lives in FanHero. */
export function FanArt({ open, active, uid }: FanArtProps) {
  const labels = clamp01((open - 0.85) / 0.15);
  const edge = (SPAN / 2) * open + W * (1 - open) * 0.5;
  const chapterSpan = SPAN / CHAPTERS.length;
  return (
    <svg viewBox="-445 -440 890 545" className="h-auto w-full select-none transition-transform duration-base ease-out" aria-hidden="true">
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
        <clipPath id={`${uid}-wedge`}>
          <path d={sectorPath(-W / 2 - 0.25, W / 2 + 0.25)} />
        </clipPath>
        <Painting id={`${uid}-art`} />
      </defs>

      {/* Sticks (nan) behind the leaf */}
      {Array.from({ length: PANELS }, (_, i) => (
        <polygon
          key={i}
          points={`-2.5,-18 2.5,-18 6.5,${-R_INNER - 30} -6.5,${-R_INNER - 30}`}
          fill="#D3AC72"
          stroke="#8B5A2B"
          strokeWidth="0.8"
          transform={`rotate(${panelAngle(i, PANELS) * open})`}
        />
      ))}

      {/* Leaf: each fold shows its own slice of the painting, so the picture is whole only when open */}
      {Array.from({ length: PANELS }, (_, i) => {
        const final = panelAngle(i, PANELS);
        return (
          <g key={i} transform={`rotate(${final * open})`}>
            <g clipPath={`url(#${uid}-wedge)`}>
              <use href={`#${uid}-art`} transform={`rotate(${-final})`} />
            </g>
            <path d={sectorPath(-W / 2, 0)} fill="#FFFFFF" opacity="0.1" />
            <path d={sectorPath(0, W / 2)} fill="#5A3A1A" opacity="0.1" />
            <path
              d={sectorPath(-W / 2, W / 2)}
              fill="none"
              stroke="#6E4622"
              strokeOpacity="0.35"
              strokeWidth="1.1"
            />
          </g>
        );
      })}

      {/* Chapters: dim the others while one is highlighted, numbers and names on the leaf */}
      {labels > 0 && (
        <g opacity={labels}>
          {CHAPTERS.map((chapter, i) => {
            const from = -SPAN / 2 + chapterSpan * i;
            const centre = from + chapterSpan / 2;
            const isActive = i === active;
            return (
              <g key={chapter.id}>
                {active >= 0 && !isActive && (
                  <path d={sectorPath(from, from + chapterSpan)} fill={INK} opacity="0.22" />
                )}
                <g transform={`rotate(${centre})`}>
                  <circle cx="0" cy="-200" r="20" fill={isActive ? ACCENT : INK} />
                  <text y="-194" textAnchor="middle" fontSize="16" fontWeight="600" fill={PAPER}>
                    {String(i + 1).padStart(2, '0')}
                  </text>
                  <text
                    y="-388"
                    className="max-sm:hidden"
                    textAnchor="middle"
                    fontSize="18"
                    fontWeight="600"
                    fill={INK}
                    stroke={PAPER}
                    strokeWidth="4"
                    paintOrder="stroke"
                    strokeLinejoin="round"
                  >
                    {chapter.short}
                  </text>
                </g>
              </g>
            );
          })}
        </g>
      )}

      {/* Guard sticks (nan cái), rivet and tassel on top */}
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
      <circle cx="0" cy="0" r="12" fill="#3A2412" stroke="#D3AC72" strokeWidth="2.5" />
      <circle cx="0" cy="0" r="4" fill="#D3AC72" />
    </svg>
  );
}
