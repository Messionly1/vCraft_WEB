// Đặt quạt xòe cạnh bàn tay người lớn để người mua sỉ cảm được cỡ thật (ảnh chụp không cho cảm giác này).
import { HAND_CM, handRatio } from './size';

const H = 170;

function fanPath(cx: number, base: number, r: number) {
  const pts = (rr: number, deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return [cx + rr * Math.sin(rad), base - rr * Math.cos(rad)].map((n) => n.toFixed(1));
  };
  const [x1, y1] = pts(r, -75);
  const [x2, y2] = pts(r, 75);
  const [x3, y3] = pts(r * 0.38, 75);
  const [x4, y4] = pts(r * 0.38, -75);
  return `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r * 0.38} ${r * 0.38} 0 0 0 ${x4} ${y4}Z`;
}

export function SizePreview({ lengthCm, className }: { lengthCm: number; className?: string }) {
  // One scale for both, so the larger of the two fills the height.
  const k = (H - 24) / Math.max(lengthCm, HAND_CM);
  const r = lengthCm * k;
  const base = H - 6;
  const fanCx = 12 + r * Math.sin((75 * Math.PI) / 180);
  const handW = 9 * k;
  const handH = HAND_CM * k;
  const handX = fanCx * 2 - 12 + 18;
  // Room for the hand label, which is wider than a small hand.
  const width = handX + Math.max(handW, 92) + 8;
  const u = handW / 90; // hand drawn in a 90 × 185 mm box

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${width.toFixed(0)} ${H}`}
        className="h-auto max-h-48 w-full"
        role="img"
        aria-label={`Quạt dài ${Math.round(lengthCm)} cm, khoảng ${handRatio(lengthCm)} lần bàn tay người lớn`}
      >
        <line x1="0" x2={width} y1={base} y2={base} stroke="#DCCBA8" strokeWidth="1" />
        <path d={fanPath(fanCx, base, r)} fill="#F2E6CF" stroke="#8B5A2B" strokeWidth="1.2" />
        {Array.from({ length: 11 }, (_, i) => {
          const deg = -75 + i * 15;
          const rad = (deg * Math.PI) / 180;
          return (
            <line
              key={i}
              x1={fanCx}
              y1={base}
              x2={fanCx + r * Math.sin(rad)}
              y2={base - r * Math.cos(rad)}
              stroke="#A8733A"
              strokeWidth={i === 0 || i === 10 ? 2.2 : 0.9}
            />
          );
        })}
        <circle cx={fanCx} cy={base} r="3" fill="#523419" />
        {/* Hand silhouette */}
        <g
          transform={`translate(${handX} ${base - handH}) scale(${u})`}
          fill="#D3AC72"
          opacity="0.9"
        >
          <rect x="10" y="88" width="72" height="97" rx="22" />
          <rect x="12" y="30" width="15" height="72" rx="7.5" />
          <rect x="30" y="8" width="15" height="90" rx="7.5" />
          <rect x="48" y="0" width="15" height="96" rx="7.5" />
          <rect x="66" y="16" width="14" height="82" rx="7" />
          <rect x="0" y="96" width="16" height="56" rx="8" transform="rotate(-30 14 150)" />
        </g>
        <text x={fanCx} y="12" textAnchor="middle" fontSize="11" fill="#6B5E50">
          Quạt {Math.round(lengthCm)} cm
        </text>
        <text x={width - 4} y="12" textAnchor="end" fontSize="11" fill="#6B5E50">
          Bàn tay ~{HAND_CM.toLocaleString('vi-VN')} cm
        </text>
      </svg>
      <figcaption className="text-sm text-ink-muted">
        Dài khoảng {handRatio(lengthCm)} lần bàn tay người lớn.
      </figcaption>
    </figure>
  );
}
