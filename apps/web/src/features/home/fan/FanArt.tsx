import { memo, useEffect } from 'react';
import { loadBrushFont } from '../../../shared/lib/brushFont';
import { CHAPTERS } from './chapters';
import { R_INNER, R_OUTER, SPAN, clamp01, panelAngle, panelWidth, sectorPath } from './geometry';

export const PANELS = CHAPTERS.length * 3;
const W = panelWidth(PANELS);

// Colours follow the design tokens (tailwind.config.ts): ink, paper, brand (tre), accent (sơn son).
const INK = '#2B2118';
const PAPER = '#FCF9F2';
const ACCENT = '#B3261E';
const GOLD = '#D9A520';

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
      {/* Gold leaf border along the rim */}
      <path
        d={sectorPath(-SPAN / 2 - 2, SPAN / 2 + 2, R_OUTER - 16, R_OUTER - 11)}
        fill={GOLD}
        opacity="0.85"
      />
      <path
        d={sectorPath(-SPAN / 2 - 2, SPAN / 2 + 2, R_OUTER - 7, R_OUTER - 5)}
        fill={GOLD}
        opacity="0.6"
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
      <radialGradient id={`${id}-sun`} cx="108" cy="-332" r="40" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#FF8A4C" />
        <stop offset="0.6" stopColor="#E2442A" />
        <stop offset="1" stopColor="#A3160F" />
      </radialGradient>
      <linearGradient
        id={`${id}-jade`}
        x1="0"
        y1="-300"
        x2="0"
        y2="-120"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0" stopColor="#7BC2B2" />
        <stop offset="1" stopColor="#7BC2B2" stopOpacity="0" />
      </linearGradient>
      <linearGradient
        id={`${id}-deep`}
        x1="0"
        y1="-250"
        x2="0"
        y2="-112"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0" stopColor="#2F7468" />
        <stop offset="1" stopColor="#2F7468" stopOpacity="0" />
      </linearGradient>
      <circle cx="118" cy="-322" r="44" fill="none" stroke={GOLD} strokeWidth="3" opacity="0.9" />
      <circle cx="118" cy="-322" r="36" fill={`url(#${id}-sun)`} />
      {/* Gold clouds */}
      <g fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round" opacity="0.9">
        <path d="M150 -300q14 -14 28 0q14 -14 28 0m-42 0q8 10 20 6" />
        <path d="M-150 -330q10 -10 20 0q10 -10 20 0" />
      </g>
      <path
        d="M-340 -175Q-265 -268-190 -205Q-118 -305-36 -214Q34 -286 104 -208Q172 -258 252 -182Q312 -220 370 -150L370 -120L-340 -120Z"
        fill={`url(#${id}-jade)`}
        opacity="0.75"
      />
      <path
        d="M-262 -150Q-186 -222-112 -160Q-44 -238 40 -152Q118 -196 206 -142L206 -112L-262 -112Z"
        fill={`url(#${id}-deep)`}
        opacity="0.8"
      />
      {/* Swallows: cobalt with gold wing tips */}
      {[
        [-60, -352, 0.42, -10],
        [-18, -374, 0.32, 8],
        [-98, -330, 0.28, -4],
      ].map(([x, y, k, r]) => (
        <g key={`${x}`} transform={`translate(${x} ${y}) rotate(${r}) scale(${k})`}>
          <path
            d="M-4 -2Q-38 -32-82 -24Q-44 -12-10 6ZM4 -2Q38 -32 82 -24Q44 -12 10 6Z"
            fill={`url(#${id}-wing)`}
          />
          <path d="M-5 18L-18 58L-2 22L2 22L18 58L5 18Z" fill="#1A2A8C" />
          <ellipse cx="0" cy="6" rx="9" ry="17" fill="#2443C4" />
          <ellipse cx="0" cy="-6" rx="5.5" ry="4.5" fill="#F0462A" />
        </g>
      ))}
      <linearGradient
        id={`${id}-wing`}
        x1="-82"
        y1="0"
        x2="82"
        y2="0"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0" stopColor={GOLD} />
        <stop offset="0.2" stopColor="#1A2A8C" />
        <stop offset="0.5" stopColor="#4F7BFF" />
        <stop offset="0.8" stopColor="#1A2A8C" />
        <stop offset="1" stopColor={GOLD} />
      </linearGradient>
      {/* Bamboo on the left */}
      <g stroke="#24432C" strokeLinecap="round" fill="none" opacity="0.8">
        <path d="M-345 -60Q-318 -200-262 -340" strokeWidth="6" />
        <path d="M-310 -40Q-298 -150-240 -250" strokeWidth="4" />
      </g>
      <g fill="#2E5A36" opacity="0.8">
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
        fontFamily="'Water Brush', Lora, Georgia, serif"
        fontSize="44"
        fill={INK}
        opacity="0.9"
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
  useEffect(() => void loadBrushFont(), []);
  const labels = clamp01((open - 0.85) / 0.15);
  const edge = (SPAN / 2) * open + W * (1 - open) * 0.5;
  const chapterSpan = SPAN / CHAPTERS.length;
  return (
    <svg
      viewBox="-445 -440 890 545"
      className="h-auto w-full select-none transition-transform duration-base ease-out"
      aria-hidden="true"
    >
      <defs>
        <radialGradient
          id={`${uid}-art-paper`}
          cx="0"
          cy="0"
          r={R_OUTER}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0.35" stopColor="#FBF1DC" />
          <stop offset="1" stopColor="#EBCF9A" />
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
