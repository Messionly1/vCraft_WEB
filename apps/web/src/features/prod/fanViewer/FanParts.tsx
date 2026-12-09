// Từng lớp của quạt, mỗi lớp là một SVG cùng hệ tọa độ: đinh chốt ở (0, 0), quạt mở lên trên.
import { memo } from 'react';
import { ribAngles } from './model';

export const VIEW_BOX = '-226 -236 452 262';
export const R_LEAF = 200;
export const R_INNER = 74;
const RIBS = 15;

const f = (n: number) => n.toFixed(2);

function polar(r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [r * Math.sin(rad), -r * Math.cos(rad)];
}

export function sector(from: number, to: number, rIn = R_INNER, rOut = R_LEAF) {
  const [x1, y1] = polar(rOut, from);
  const [x2, y2] = polar(rOut, to);
  const [x3, y3] = polar(rIn, to);
  const [x4, y4] = polar(rIn, from);
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  return `M${f(x1)} ${f(y1)}A${rOut} ${rOut} 0 ${large} 1 ${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}A${rIn} ${rIn} 0 ${large} 0 ${f(x4)} ${f(y4)}Z`;
}

/** A tapered stick from the rivet to radius `r`. */
function stick(angle: number, r: number, base: number, tip: number) {
  const [bx1, by1] = polar(base / 2, angle - 90);
  const [bx2, by2] = polar(base / 2, angle + 90);
  const [ex, ey] = polar(r, angle);
  const [tx1, ty1] = polar(tip / 2, angle - 90);
  const [tx2, ty2] = polar(tip / 2, angle + 90);
  return `M${f(bx1)} ${f(by1)}L${f(ex + tx1)} ${f(ey + ty1)}L${f(ex + tx2)} ${f(ey + ty2)}L${f(bx2)} ${f(by2)}Z`;
}

/** Mix two hex colours, t in 0…1. */
function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + ((pb[i] ?? v) - v) * t)).join(',')})`;
}

export const Ribs = memo(function Ribs({ spread }: { spread: number }) {
  const angles = ribAngles(RIBS, spread);
  return (
    <g>
      <defs>
        <linearGradient
          id="fv-bamboo"
          x1="0"
          y1="0"
          x2="0"
          y2="-220"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#8B5A2B" />
          <stop offset="0.5" stopColor="#C1904F" />
          <stop offset="1" stopColor="#D3AC72" />
        </linearGradient>
      </defs>
      {angles.map((angle, i) => {
        const guard = i === 0 || i === angles.length - 1;
        return (
          <path
            key={i}
            d={guard ? stick(angle, R_LEAF + 14, 13, 8) : stick(angle, R_LEAF - 4, 7, 3)}
            fill={guard ? '#6E4622' : 'url(#fv-bamboo)'}
            stroke="#523419"
            strokeOpacity="0.35"
            strokeWidth="0.6"
          />
        );
      })}
    </g>
  );
});

/** The pleated leaf; each pleat catches the light by how much it faces `light` (deg). */
export const Leaf = memo(function Leaf({
  spread,
  light,
  backlit,
  silk,
}: {
  spread: number;
  light: number;
  backlit: boolean;
  silk: boolean;
}) {
  const angles = ribAngles(RIBS, spread);
  const dark = silk ? '#E7D3C2' : '#E2D0AA';
  const bright = silk ? '#FFF6F0' : '#FFFAEE';
  return (
    <g opacity={backlit ? 0.74 : 1}>
      {angles.slice(1).map((to, i) => {
        const from = angles[i] ?? to;
        const face = (from + to) / 2 + (i % 2 ? 70 : -70);
        const lit = 0.5 + 0.5 * Math.cos(((face - light) * Math.PI) / 180);
        return (
          <path
            key={i}
            d={sector(from, to)}
            fill={backlit ? mix('#F6E3B8', '#FFF3D6', lit) : mix(dark, bright, lit)}
            stroke="#8B5A2B"
            strokeOpacity="0.28"
            strokeWidth="0.6"
          />
        );
      })}
      {/* Rim line along the edge of the leaf */}
      <path d={sector(-spread / 2, spread / 2, R_LEAF - 7, R_LEAF)} fill="#A8733A" opacity="0.35" />
    </g>
  );
});

const ARC = (r: number, from: number, to: number) => {
  const [x1, y1] = polar(r, from);
  const [x2, y2] = polar(r, to);
  return `M${f(x1)} ${f(y1)}A${r} ${r} 0 0 1 ${f(x2)} ${f(y2)}`;
};

/** The painting on the front, clipped to the opened part of the leaf. */
export const Painting = memo(function Painting({ spread }: { spread: number }) {
  const s = spread / 2;
  return (
    <g>
      <defs>
        <clipPath id="fv-open">
          <path d={sector(-s, s)} />
        </clipPath>
        <path id="fv-title" d={ARC(178, -38, 38)} />
      </defs>
      <g clipPath="url(#fv-open)">
        <circle cx="70" cy="-158" r="22" fill="#B3261E" opacity="0.82" />
        <path
          d="M-200 -88Q-150 -150-104 -112Q-58 -176-4 -116Q46 -162 92 -110Q140 -142 200 -92L200 -60L-200 -60Z"
          fill="#2B2118"
          opacity="0.16"
        />
        <path
          d="M-170 -80Q-118 -126-70 -90Q-22 -140 34 -88Q86 -116 150 -80L150 -60L-170 -60Z"
          fill="#2B2118"
          opacity="0.28"
        />
        <g stroke="#2B2118" fill="none" strokeLinecap="round" opacity="0.6">
          <path d="M-128 -40Q-112 -120-70 -196" strokeWidth="4" />
          <path d="M-104 -40Q-94 -100-58 -160" strokeWidth="2.6" />
          <path d="M-20 -196q6 -5 11 0q5 -5 11 0" strokeWidth="1.6" />
          <path d="M8 -206q4 -4 8 0q4 -4 8 0" strokeWidth="1.4" />
        </g>
        <g fill="#2B2118" opacity="0.62">
          {[
            [-96, -120, -30],
            [-86, -146, 24],
            [-104, -168, -46],
            [-70, -178, 18],
            [-80, -100, 40],
          ].map(([x, y, r]) => (
            <path
              key={`${x}${y}`}
              d="M0 0Q10 -4 28 0Q10 4 0 0Z"
              transform={`translate(${x} ${y}) rotate(${r})`}
            />
          ))}
        </g>
        <text fontFamily="Lora, Georgia, serif" fontStyle="italic" fontSize="17" fill="#2B2118">
          <textPath href="#fv-title" startOffset="50%" textAnchor="middle">
            Làng quạt Chàng Sơn
          </textPath>
        </text>
        <g transform="translate(132 -128) rotate(14)">
          <rect x="-9" y="-9" width="18" height="18" rx="2" fill="#B3261E" />
          <text y="4" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FCF9F2">
            Sơn
          </text>
        </g>
      </g>
    </g>
  );
});

/** The back carries a short poem; drawn mirrored so it reads right when the fan is turned. */
export const BackPoem = memo(function BackPoem({ spread }: { spread: number }) {
  const s = spread / 2;
  return (
    <g transform="scale(-1 1)">
      <defs>
        <clipPath id="fv-open-back">
          <path d={sector(-s, s)} />
        </clipPath>
        <path id="fv-poem-1" d={ARC(160, -46, 46)} />
        <path id="fv-poem-2" d={ARC(128, -46, 46)} />
      </defs>
      <g clipPath="url(#fv-open-back)" fontFamily="Lora, Georgia, serif" fill="#3A2412">
        <text fontSize="15" fontStyle="italic">
          <textPath href="#fv-poem-1" startOffset="50%" textAnchor="middle">
            Gió đưa cành trúc la đà
          </textPath>
        </text>
        <text fontSize="13" fontStyle="italic" opacity="0.8">
          <textPath href="#fv-poem-2" startOffset="50%" textAnchor="middle">
            quạt nan Chàng Sơn mát cả trời quê
          </textPath>
        </text>
      </g>
    </g>
  );
});

export function Rivet() {
  return (
    <g>
      <defs>
        <radialGradient id="fv-brass" cx="35%" cy="35%" r="70%">
          <stop offset="0" stopColor="#F6E2B0" />
          <stop offset="0.55" stopColor="#C1904F" />
          <stop offset="1" stopColor="#6E4622" />
        </radialGradient>
      </defs>
      <circle r="11" fill="url(#fv-brass)" stroke="#3A2412" strokeWidth="1.2" />
      <circle r="3.4" fill="#523419" />
    </g>
  );
}
