// Tranh mực nhỏ cho từng mốc của trang QR (SCR-06): mỗi công đoạn một cảnh vẽ kiểu thủy mặc,
// điểm một chấm son. Chỉ để trang trí, tên công đoạn vẫn nằm trong tiêu đề mốc.
import type { ReactNode } from 'react';
import { inkScene, type InkScene } from './stageInk';

const INK = '#2b2620';
const WASH = 'rgb(43 38 32 / 0.14)';
const SON = '#b3261e';

/** Ribs of an open fan from a pivot, as brush strokes. */
function ribs(cx: number, cy: number, r: number, from: number, to: number, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const a = ((from + ((to - from) * i) / (n - 1) - 90) * Math.PI) / 180;
    return `M${cx} ${cy} L${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

function fanLeaf(cx: number, cy: number, r: number, inner: number, span: number) {
  const pt = (rad: number, deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(cx + rad * Math.cos(a)).toFixed(1)} ${(cy + rad * Math.sin(a)).toFixed(1)}`;
  };
  const h = span / 2;
  return `M${pt(inner, -h)} L${pt(r, -h)} A${r} ${r} 0 0 1 ${pt(r, h)} L${pt(inner, h)} A${inner} ${inner} 0 0 0 ${pt(inner, -h)}Z`;
}

const SCENES: Record<InkScene, ReactNode> = {
  bamboo: (
    <>
      <path
        d="M40 78 C 38 50 40 26 44 4"
        stroke={INK}
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M60 78 C 60 56 62 34 66 14"
        stroke={INK}
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        opacity="0.7"
      />
      {[24, 46, 64].map((y) => (
        <path key={y} d={`M36 ${y} h9`} stroke="#f8f1de" strokeWidth="1.6" />
      ))}
      {[
        [44, 10, -30],
        [44, 18, 20],
        [66, 20, -20],
        [66, 28, 30],
      ].map(([x, y, a], i) => (
        <path
          key={i}
          d="M0 0 C 8 -3 20 -3 30 0 C 20 3 8 3 0 0Z"
          fill={INK}
          transform={`translate(${x} ${y}) rotate(${a})`}
        />
      ))}
      <circle cx="96" cy="16" r="7" fill={SON} opacity="0.85" />
    </>
  ),
  split: (
    <>
      <path d="M20 66 L58 40" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M58 40 Q ${80 + i * 4} ${26 + i * 6} ${104} ${14 + i * 10}`}
          stroke={INK}
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
        />
      ))}
      <path d="M52 30 L66 24 L70 32 L56 38Z" fill={WASH} stroke={INK} strokeWidth="1.4" />
      <path d="M66 24 L84 10" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <circle cx="28" cy="20" r="2" fill={SON} />
      <circle cx="36" cy="14" r="1.4" fill={SON} />
    </>
  ),
  dry: (
    <>
      <circle cx="96" cy="18" r="11" fill={SON} opacity="0.85" />
      <path d="M8 66 H112" stroke={INK} strokeWidth="2.4" />
      <path d="M16 66 V40 M104 66 V40 M16 40 H104" stroke={INK} strokeWidth="1.8" fill="none" />
      {Array.from({ length: 13 }, (_, i) => (
        <path
          key={i}
          d={`M${22 + i * 6.4} 40 V64`}
          stroke={INK}
          strokeWidth="1.8"
          opacity={0.55 + (i % 3) * 0.15}
        />
      ))}
      <path d="M20 74 Q 60 70 100 74" stroke={WASH} strokeWidth="6" fill="none" />
    </>
  ),
  drill: (
    <>
      <path
        d={ribs(60, 70, 52, -70, 70, 11)}
        stroke={INK}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="60" cy="70" r="4.5" fill="#f8f1de" stroke={INK} strokeWidth="2" />
      <circle cx="60" cy="70" r="1.5" fill={SON} />
      <path d="M88 16 L68 60" stroke={INK} strokeWidth="2.4" />
      <path d="M84 8 h12 v8 h-12Z" fill={WASH} stroke={INK} strokeWidth="1.4" />
    </>
  ),
  paper: (
    <>
      <path d={fanLeaf(60, 74, 58, 22, 140)} fill={WASH} />
      <path d={fanLeaf(60, 74, 58, 22, 140)} fill="none" stroke={INK} strokeWidth="1.6" />
      <path d={ribs(60, 74, 22, -70, 70, 9)} stroke={INK} strokeWidth="1.4" />
      <path d="M92 8 L74 34" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M74 34 l-4 7 l7 -3Z" fill={INK} />
    </>
  ),
  paint: (
    <>
      <path d={fanLeaf(60, 74, 58, 22, 140)} fill="#f3e6c6" stroke={INK} strokeWidth="1.6" />
      <path
        d="M26 52 C 40 40 56 36 72 26 C 80 22 86 22 92 24"
        stroke={INK}
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      {[
        [48, 40],
        [64, 30],
        [82, 22],
        [38, 46],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.4" fill={SON} />
      ))}
      <path d="M110 4 L96 30" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  finish: (
    <>
      <path d="M50 10 L70 10 L64 66 L56 66Z" fill="#e9d7ae" stroke={INK} strokeWidth="1.6" />
      {[54, 58, 62, 66].map((x) => (
        <path
          key={x}
          d={`M${x} 10 L${(x + 60) / 2} 66`}
          stroke={INK}
          strokeWidth="0.9"
          opacity="0.6"
        />
      ))}
      <circle cx="60" cy="66" r="2.6" fill={INK} />
      <path d="M60 68 C 58 72 62 74 60 78" stroke={SON} strokeWidth="2" fill="none" />
      <path d="M57 76 h6 l-1 4 h-4Z" fill={SON} />
    </>
  ),
  inspect: (
    <>
      <path d={fanLeaf(50, 74, 50, 18, 130)} fill={WASH} stroke={INK} strokeWidth="1.5" />
      <path d={ribs(50, 74, 18, -65, 65, 8)} stroke={INK} strokeWidth="1.2" />
      <circle cx="84" cy="30" r="14" fill="rgb(248 241 222 / 0.6)" stroke={INK} strokeWidth="2.4" />
      <path d="M94 40 L108 56" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path
        d="M78 30 l4 4 l8 -9"
        stroke={SON}
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  done: (
    <>
      <path d={fanLeaf(52, 76, 56, 20, 150)} fill="#f3e6c6" stroke={INK} strokeWidth="1.6" />
      <path d={ribs(52, 76, 20, -75, 75, 10)} stroke={INK} strokeWidth="1.3" />
      <path d="M20 48 Q 52 24 84 48" stroke={INK} strokeWidth="1.4" fill="none" opacity="0.5" />
      <rect x="86" y="8" width="24" height="24" rx="3" fill={SON} transform="rotate(8 98 20)" />
      <path
        d="M92 16 h12 M92 21 h12 M92 26 h8"
        stroke="#f8f1de"
        strokeWidth="1.6"
        transform="rotate(8 98 20)"
      />
    </>
  ),
};

export function InkVignette({ stageName, className }: { stageName: string; className?: string }) {
  return (
    <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
      {SCENES[inkScene(stageName)]}
    </svg>
  );
}
