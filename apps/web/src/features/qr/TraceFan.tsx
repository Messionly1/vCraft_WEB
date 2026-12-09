// "Hành trình xòe quạt" của trang truy xuất (SCR-QR): mỗi mốc sản xuất là một nếp quạt, cuộn đến
// mốc nào thì nếp đó mở ra. Lô đang sản xuất còn các nếp chờ (nét đứt); lô hoàn thành xòe trọn.

const SPAN = 150;
const R = 100;
const R_IN = 30;

function polar(r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [r * Math.sin(rad), -r * Math.cos(rad)];
}

function sector(from: number, to: number) {
  const [x1, y1] = polar(R, from);
  const [x2, y2] = polar(R, to);
  const [x3, y3] = polar(R_IN, to);
  const [x4, y4] = polar(R_IN, from);
  const f = (n: number) => n.toFixed(2);
  return `M${f(x1)} ${f(y1)}A${R} ${R} 0 0 1 ${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}A${R_IN} ${R_IN} 0 0 0 ${f(x4)} ${f(y4)}Z`;
}

/** Number of folds drawn: every milestone, plus waiting folds while the batch is still in production. */
export function traceSlots(milestones: number, completed: boolean) {
  if (completed) return Math.max(1, milestones);
  return Math.max(9, milestones + 1);
}

export function TraceFan({
  milestones,
  completed,
  progress,
}: {
  milestones: number;
  completed: boolean;
  /** 0 … milestones, from scroll. */
  progress: number;
}) {
  const slots = traceSlots(milestones, completed);
  const w = SPAN / slots;
  const start = -SPAN / 2;
  const open = (i: number) => Math.min(1, Math.max(0, progress - i));
  const active = Math.min(milestones, Math.max(1, Math.round(progress))) - 1;
  const lastEdge = start + w * (milestones - 1 + open(milestones - 1));
  const whole = completed && progress >= milestones - 0.02;
  return (
    <svg viewBox="-106 -106 212 118" className="h-auto w-full" aria-hidden="true">
      {Array.from({ length: slots }, (_, i) => {
        const from = start + w * i;
        if (i >= milestones) {
          return (
            <path
              key={i}
              d={sector(from, from + w)}
              fill="none"
              stroke="#9C8E7D"
              strokeWidth="0.8"
              strokeDasharray="3 3"
            />
          );
        }
        const u = open(i);
        if (u <= 0) return null;
        return (
          <path
            key={i}
            d={sector(from, from + w * u)}
            fill={i === active ? '#F2E6CF' : i % 2 ? '#EDE3CC' : '#F7F1E3'}
            stroke="#8B5A2B"
            strokeOpacity="0.5"
            strokeWidth="0.8"
          />
        );
      })}
      {/* Ribs: one at the right edge of every opened fold */}
      {Array.from({ length: milestones }, (_, i) => {
        const u = open(i);
        if (u <= 0) return null;
        const [x, y] = polar(R + 2, start + w * (i + u));
        return (
          <line
            key={i}
            x1="0"
            y1="0"
            x2={x}
            y2={y}
            stroke={i === active ? '#B3261E' : '#A8733A'}
            strokeWidth={i === active ? 2.4 : 1.4}
            strokeLinecap="round"
          />
        );
      })}
      {/* Guard sticks */}
      {[start, progress > 0 ? lastEdge : start].map((angle, i) => {
        const [x, y] = polar(R + 4, angle);
        return (
          <line
            key={i}
            x1="0"
            y1="0"
            x2={x}
            y2={y}
            stroke="#6E4622"
            strokeWidth="3"
            strokeLinecap="round"
          />
        );
      })}
      <circle r="5" fill="#3A2412" stroke="#D3AC72" strokeWidth="1.5" />
      {whole && (
        <g transform="translate(78 0) rotate(-10)">
          <rect
            x="-26"
            y="-10"
            width="52"
            height="20"
            rx="2"
            fill="none"
            stroke="#B3261E"
            strokeWidth="1.6"
          />
          <text y="4" textAnchor="middle" fontSize="9" fontWeight="700" fill="#B3261E">
            HOÀN THÀNH
          </text>
        </g>
      )}
    </svg>
  );
}
