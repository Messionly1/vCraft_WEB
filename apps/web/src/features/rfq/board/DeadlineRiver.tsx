import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { formatThousands } from '../../../shared/lib/format';
import { cn } from '../../../shared/ui';
import { remainingLabel } from '../visual/rfqVisual';
import { placeBoats, riverTicks, riverX, sailColour, shortLeft, type Boat } from './boardLogic';

// "Bến hạn" (SCR-10): the open requests as cargo boats on a river. The dock on the right is the
// bid deadline: the closer a boat is to it, the less time is left (log scale, the last days get
// the most room). Boat size follows the quantity, sail colour the category. An artisan sees at a
// glance which orders are urgent and which are big.

const LANES = 4;
const DAY = 86_400_000;

function BoatShape({ boat }: { boat: Boat }) {
  const sail = sailColour(boat.item.category?.id);
  const cargo = boat.size + 1;
  return (
    <svg viewBox="0 0 120 80" className="vc-boat-art" aria-hidden="true">
      {/* mast and sail */}
      <rect x="57" y="6" width="3" height="50" fill="#523419" />
      <path d="M60 8 L60 50 L96 50 Q86 30 60 8 Z" fill={sail} opacity="0.92" />
      {[20, 30, 40].map((y) => (
        <line
          key={y}
          x1="60"
          y1={y}
          x2={60 + (y - 8) * 0.8}
          y2={y}
          stroke="#fcf9f2"
          strokeWidth="0.8"
          opacity="0.6"
        />
      ))}
      {/* cargo: bundles of fans */}
      {Array.from({ length: cargo }, (_, i) => (
        <path
          key={i}
          d={`M${22 + i * 10} 56 A 6 6 0 0 1 ${34 + i * 10} 56 Z`}
          fill="#d3ac72"
          stroke="#8b5a2b"
          strokeWidth="0.8"
        />
      ))}
      {/* hull */}
      <path d="M6 56 L114 56 Q104 74 84 74 L30 74 Q12 72 6 56 Z" fill="#6e4622" />
      <path d="M10 60 L110 60" stroke="#a8733a" strokeWidth="2" />
    </svg>
  );
}

export function DeadlineRiver({
  items,
  now,
}: {
  items: Schemas['QuoteRequestSummary'][];
  now: number;
}) {
  const { boats, span } = placeBoats(items, now, LANES);
  const docked = items.length - boats.length;
  return (
    <div className="grid gap-2">
      <div className="vc-river-scroll">
        <div
          className="vc-river"
          role="group"
          aria-label="Bến hạn: yêu cầu xếp theo thời gian còn nhận báo giá"
        >
          <div className="vc-river-bank is-far" aria-hidden="true" />
          <div className="vc-river-water" aria-hidden="true" />
          <div className="vc-river-bank is-near" aria-hidden="true">
            {riverTicks(span).map((days) => (
              <span
                key={days}
                className="vc-river-tick"
                style={{ left: `${riverX(days * DAY, span) * 100}%` }}
              >
                {days} ngày
              </span>
            ))}
          </div>
          <div className="vc-river-dock" aria-hidden="true">
            <span className="vc-river-dock-sign">Bến hạn</span>
          </div>
          <ol className="vc-boats">
            {boats.map((boat, index) => {
              const left = remainingLabel(boat.msLeft) ?? 'Sắp hết hạn';
              const style = {
                left: `${boat.x * 100}%`,
                top: `${12 + boat.lane * 18.5}%`,
                '--bob-delay': `${(index % 5) * -0.7}s`,
                zIndex: 10 + boat.lane,
              } as CSSProperties;
              return (
                <li
                  key={boat.item.id}
                  className={cn('vc-boat', `is-size-${boat.size}`)}
                  style={style}
                >
                  <Link
                    to={`/san-yeu-cau/${encodeURIComponent(boat.item.id)}`}
                    className="vc-boat-link"
                    aria-label={`${boat.item.title}: ${formatThousands(boat.item.quantity)} chiếc, ${left.toLowerCase()}, ${boat.item.bidCount} báo giá kín`}
                  >
                    <BoatShape boat={boat} />
                    <span className="vc-boat-label">
                      <span className="vc-boat-title">{boat.item.title}</span>
                      <span className="vc-boat-meta">
                        {formatThousands(boat.item.quantity)} chiếc
                      </span>
                      <span className="vc-boat-meta">{shortLeft(boat.msLeft)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          {boats.length === 0 && (
            <p className="vc-river-empty">
              Không có thuyền nào đang chờ báo giá trên khúc sông này.
            </p>
          )}
        </div>
      </div>
      <p className="text-sm text-ink-muted">
        Thuyền càng gần bến bên phải thì càng sắp hết hạn nhận báo giá. Thuyền to chở đơn lớn; màu
        buồm theo danh mục.
        {docked > 0 &&
          ` ${docked} yêu cầu trên trang này không còn nhận báo giá nên không xuống sông.`}
      </p>
    </div>
  );
}
