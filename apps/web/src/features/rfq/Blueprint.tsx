import { useState } from 'react';
import { formatThousands } from '../../shared/lib/format';
import { Button, cn } from '../../shared/ui';
import {
  DEFAULT_SPEC,
  FACES,
  LEAF_SHARE,
  LOGO_SPOTS,
  RIBS_MAX,
  RIBS_MIN,
  RIB_CM_MAX,
  RIB_CM_MIN,
  describeWithSpec,
  laborShares,
  readSpec,
  specSentence,
  type FanSpec,
} from './fanSpec';

const W = 640;
const H = 420;
const PX = 320;
const PY = 330;
const R = 250;
const SPREAD = 160;
const FACE_FILL: Record<FanSpec['face'], string> = {
  'giay-do': 'rgb(247 241 227 / 0.16)',
  lua: 'rgb(227 93 79 / 0.22)',
  vai: 'rgb(211 172 114 / 0.22)',
};
// Materials in gold, then the stages along an earthy ramp: distinct enough for up to 11 parts.
const SHARE_COLORS = [
  '#B8892B',
  '#24477A',
  '#E35D4F',
  '#6E9C7A',
  '#D3AC72',
  '#8FB3D9',
  '#8C1C16',
  '#C9D6E8',
  '#523419',
  '#F2B8A8',
  '#9C8E7D',
];

const pt = (deg: number, r: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [PX + r * Math.sin(a), PY - r * Math.cos(a)];
};
const xy = ([x, y]: [number, number]) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** Technical drawing of the fan: front view, ribs, leaf band, dimensions and the logo spot. */
function Drawing({ spec, quantity }: { spec: FanSpec; quantity: number | null }) {
  const half = SPREAD / 2;
  const inner = R * (1 - LEAF_SHARE);
  const logoAt = { giua: 0, trai: -48, phai: 48, khong: 0 }[spec.logo];
  const [lx, ly] = pt(logoAt, R * 0.73);
  // Dimension lines run beside the guard ribs, pushed out at right angles.
  const shift = (deg: number, [x, y]: [number, number]): [number, number] => {
    const [ox, oy] = pt(deg, 18);
    return [x + ox - PX, y + oy - PY];
  };
  const ribDim = [shift(-half - 90, [PX, PY]), shift(-half - 90, pt(-half, R))];
  const leafDim = [shift(half + 90, pt(half, inner)), shift(half + 90, pt(half, R))];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full rounded-control bg-cham"
      role="img"
      aria-label={`Bản vẽ quạt: ${specSentence(spec)}`}
    >
      <defs>
        <pattern id="bp-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="rgb(255 255 255 / 0.08)" />
        </pattern>
        <marker
          id="bp-arrow"
          viewBox="0 0 8 8"
          refX="4"
          refY="4"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0 0 8 4 0 8Z" fill="#FCF9F2" />
        </marker>
      </defs>
      <rect width={W} height={H} fill="url(#bp-grid)" />
      <g fill="none" stroke="#FCF9F2" strokeLinecap="round">
        {/* Leaf band */}
        <path
          d={`M${xy(pt(-half, inner))}L${xy(pt(-half, R))}A${R} ${R} 0 0 1 ${xy(pt(half, R))}L${xy(pt(half, inner))}A${inner} ${inner} 0 0 0 ${xy(pt(-half, inner))}Z`}
          fill={FACE_FILL[spec.face]}
          strokeWidth="1.6"
          className="motion-safe:transition-all motion-safe:duration-base"
        />
        {/* Ribs */}
        {Array.from({ length: spec.ribs }, (_, i) => {
          const deg = -half + (SPREAD * i) / (spec.ribs - 1);
          const guard = i === 0 || i === spec.ribs - 1;
          return (
            <line
              key={i}
              x1={PX}
              y1={PY}
              x2={pt(deg, R * (guard ? 1.02 : 0.98))[0]}
              y2={pt(deg, R * (guard ? 1.02 : 0.98))[1]}
              strokeWidth={guard ? 2.4 : 0.9}
              opacity={guard ? 1 : 0.75}
            />
          );
        })}
        <circle cx={PX} cy={PY} r="6" strokeWidth="1.6" />
        {/* Spread angle */}
        <path d={`M${xy(pt(-half, 46))}A46 46 0 0 1 ${xy(pt(half, 46))}`} strokeDasharray="3 4" />
        {[ribDim, leafDim].map(([from, to], i) => (
          <line
            key={i}
            x1={from![0]}
            y1={from![1]}
            x2={to![0]}
            y2={to![1]}
            markerStart="url(#bp-arrow)"
            markerEnd="url(#bp-arrow)"
            strokeWidth="1"
          />
        ))}
        {spec.logo !== 'khong' && (
          <rect
            x={lx - 34}
            y={ly - 16}
            width="68"
            height="32"
            rx="3"
            strokeDasharray="5 4"
            strokeWidth="1.4"
            stroke="#F9D9D5"
            transform={`rotate(${logoAt} ${lx} ${ly})`}
            className="motion-safe:transition-all motion-safe:duration-base"
          />
        )}
      </g>
      <g fill="#FCF9F2" fontFamily="Be Vietnam Pro, system-ui, sans-serif" fontSize="13">
        <text x={PX} y={PY - 56} textAnchor="middle">
          ~{SPREAD}°
        </text>
        <text x={ribDim[1]![0] + 40} y={ribDim[1]![1] - 22} textAnchor="middle">
          nan {spec.ribCm} cm
        </text>
        <text x={leafDim[1]![0] - 40} y={leafDim[1]![1] - 22} textAnchor="middle">
          mặt ~{Math.round(spec.ribCm * LEAF_SHARE)} cm
        </text>
        {spec.logo !== 'khong' && (
          <text
            x={lx}
            y={ly + 4}
            textAnchor="middle"
            fill="#F9D9D5"
            fontSize="12"
            transform={`rotate(${logoAt} ${lx} ${ly})`}
          >
            LOGO
          </text>
        )}
      </g>
      {/* Title block, as on a workshop drawing */}
      <g fontFamily="Be Vietnam Pro, system-ui, sans-serif" fill="#FCF9F2">
        <rect
          x="404"
          y="350"
          width="226"
          height="62"
          fill="none"
          stroke="#FCF9F2"
          strokeWidth="1"
        />
        <line x1="404" y1="370" x2="630" y2="370" stroke="#FCF9F2" strokeWidth="0.8" />
        <text x="412" y="364" fontSize="11" letterSpacing="1.5">
          PHIẾU ĐẶT CHẾ TÁC · vCraft
        </text>
        <text x="412" y="386" fontSize="12">
          {spec.ribs} nan · mặt {FACES.find((f) => f.id === spec.face)!.label.toLowerCase()}
        </text>
        <text x="412" y="404" fontSize="12">
          Số lượng: {quantity ? `${formatThousands(quantity)} chiếc` : 'chưa nhập'}
        </text>
        <text x="12" y="404" fontSize="11" opacity="0.75">
          Hình chiếu đứng · tỉ lệ minh họa · quạt xòe ~{SPREAD}°
        </text>
      </g>
    </svg>
  );
}

function Chips<T extends string>({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap items-start gap-1.5">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={value === item.id}
            onClick={() => onChange(item.id)}
            className={cn(
              'min-h-touch whitespace-nowrap rounded-control border px-3 text-sm',
              value === item.id
                ? 'border-cham bg-cham text-paper-light'
                : 'border-paper-edge bg-paper-light hover:border-cham',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * "Phiếu đặt chế tác": the buyer sets ribs, rib length, face and logo spot, sees a technical drawing
 * that follows, and how the value of one fan splits between materials and the chosen stages.
 */
export function Blueprint({
  description,
  quantity,
  stageNames,
  onApply,
}: {
  description: string;
  quantity: number | null;
  /** Names of the chosen stages (all stages when none is chosen). */
  stageNames: string[];
  onApply: (description: string) => void;
}) {
  const [spec, setSpec] = useState<FanSpec>(() => {
    const written = readSpec(description);
    if (written) return written;
    const size = /dài khoảng (\d+) cm khi gấp/.exec(description);
    const ribCm = size ? Number(size[1]) : DEFAULT_SPEC.ribCm;
    return { ...DEFAULT_SPEC, ribCm: Math.min(RIB_CM_MAX, Math.max(RIB_CM_MIN, ribCm)) };
  });
  const set = (patch: Partial<FanSpec>) => setSpec((value) => ({ ...value, ...patch }));
  const applied = description.includes(specSentence(spec));
  const next = applied ? null : describeWithSpec(description, spec);
  const shares = laborShares(stageNames, spec.face);

  return (
    <details open className="group rounded-control border border-paper-edge bg-paper-light">
      <summary className="flex min-h-touch cursor-pointer items-center px-3 text-sm font-medium">
        Phiếu đặt chế tác: bản vẽ và tỉ trọng công
        <span className="ml-auto text-ink-muted group-open:hidden">Mở</span>
      </summary>
      <div className="grid gap-4 border-t border-paper-edge p-3">
        <Drawing spec={spec} quantity={quantity} />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span className="flex justify-between">
              <span className="font-medium">Số nan</span>
              <span className="tabular-nums text-ink-muted">{spec.ribs} nan</span>
            </span>
            <input
              type="range"
              min={RIBS_MIN}
              max={RIBS_MAX}
              value={spec.ribs}
              onChange={(event) => set({ ribs: Number(event.target.value) })}
              className="min-h-touch w-full accent-cham"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="flex justify-between">
              <span className="font-medium">Chiều dài nan</span>
              <span className="tabular-nums text-ink-muted">{spec.ribCm} cm</span>
            </span>
            <input
              type="range"
              min={RIB_CM_MIN}
              max={RIB_CM_MAX}
              value={spec.ribCm}
              onChange={(event) => set({ ribCm: Number(event.target.value) })}
              className="min-h-touch w-full accent-cham"
            />
          </label>
          <Chips
            label="Mặt quạt"
            items={FACES}
            value={spec.face}
            onChange={(face) => set({ face })}
          />
          <Chips
            label="Vị trí logo"
            items={LOGO_SPOTS}
            value={spec.logo}
            onChange={(logo) => set({ logo })}
          />
        </div>

        <div className="grid gap-2">
          <p className="text-sm font-medium">Giá trị một chiếc quạt nằm ở đâu</p>
          <div
            className="flex h-7 overflow-hidden rounded-control border border-paper-edge"
            aria-hidden="true"
          >
            {shares.map((share, i) => (
              <span
                key={share.label}
                title={`${share.label}: ${share.percent}%`}
                className="h-full motion-safe:transition-all motion-safe:duration-base"
                style={{
                  width: `${share.percent}%`,
                  background: SHARE_COLORS[i % SHARE_COLORS.length],
                }}
              />
            ))}
          </div>
          <ul className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
            {shares.map((share, i) => (
              <li key={share.label} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-3 w-3 shrink-0 rounded-sm border border-paper-edge"
                  style={{ background: SHARE_COLORS[i % SHARE_COLORS.length] }}
                />
                <span className="min-w-0 flex-1 truncate">{share.label}</span>
                <span className="tabular-nums text-ink-muted">{share.percent}%</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-ink-muted">
            Tỉ trọng ước lượng theo kinh nghiệm các xưởng, không phải giá. Giá do từng hộ gửi trong
            báo giá kín.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={applied || next === null}
            onClick={() => next && onApply(next)}
          >
            {applied ? 'Đã ghi thông số vào mô tả' : 'Ghi thông số vào mô tả'}
          </Button>
          <span className="text-sm text-ink-muted" role="status">
            {next === null && !applied
              ? 'Mô tả đã gần 5.000 ký tự, hãy rút gọn trước.'
              : 'Thông số được ghi thành một câu trong mô tả để các hộ đọc khi báo giá.'}
          </span>
        </div>
      </div>
    </details>
  );
}
