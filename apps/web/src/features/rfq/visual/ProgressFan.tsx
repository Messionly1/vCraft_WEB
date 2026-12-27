// Quạt tiến độ (bảng làm việc xưởng, SCR-29): mỗi nan là một phần việc đang làm; giấy được dán dần
// từ tay cầm ra mép quạt theo % tiến độ đã báo (FR-RFQ-17), như chiếc quạt đang hoàn thiện trên bàn.
// Vòng mờ đánh dấu 25 / 50 / 75 / 100 %. Phần việc trễ hạn có giấy son và viền đậm. Mỗi nan là liên kết
// tới trang phần việc; danh sách thẻ bên dưới vẫn có đủ số liệu dạng chữ.
import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { formatCalendarDate, formatThousands } from '../../../shared/lib/format';
import { cn } from '../../../shared/ui';
import {
  PAPER_START,
  RIB_MAX,
  SPREAD,
  edgeArc,
  paperReach,
  paperWidth,
  polar,
  wedgePath,
} from './bidFanGeometry';
import './rfqVisual.css';

export interface ProgressItem {
  id: string;
  title: string;
  quantity: number;
  progressPercent: number;
  committedDate: string;
  isOverdue: boolean;
}

export function ProgressFan({ items, more }: { items: ProgressItem[]; more?: boolean }) {
  const [hover, setHover] = useState<string>();
  const step = items.length > 1 ? (2 * SPREAD) / (items.length - 1) : 0;
  const width = paperWidth(items.length);
  const shown = items.find(({ id }) => id === hover);
  const average = Math.round(
    items.reduce((sum, item) => sum + item.progressPercent, 0) / items.length,
  );
  const [lx, ly] = polar(-SPREAD - 10, RIB_MAX + 4);
  return (
    <figure className="vc-progfan grid justify-items-center gap-1 rounded-card border border-paper-edge bg-paper-light p-4">
      <svg
        viewBox="-122 -118 244 134"
        className="w-full max-w-lg overflow-visible"
        role="list"
        aria-label="Quạt tiến độ phần việc"
      >
        {[25, 50, 75, 100].map((pct) => (
          <path
            key={pct}
            d={edgeArc(1, paperReach(pct)) ?? undefined}
            className="vc-progfan-guide"
          />
        ))}
        <text x={lx} y={ly} className="vc-progfan-scale" textAnchor="end">
          100%
        </text>
        {items.map((item, index) => {
          const angle = items.length > 1 ? -SPREAD + index * step : 0;
          const reach = paperReach(item.progressPercent);
          return (
            <g key={item.id} role="listitem">
              <Link
                to={`/xuong/phan-viec/${item.id}`}
                aria-label={`${index + 1}. ${item.title}: ${item.progressPercent}%${item.isOverdue ? ', trễ hạn' : ''}`}
                onPointerEnter={() => setHover(item.id)}
                onPointerLeave={() => setHover(undefined)}
                onFocus={() => setHover(item.id)}
                onBlur={() => setHover(undefined)}
              >
                <g
                  className={cn(
                    'vc-progfan-rib',
                    item.isOverdue && 'is-late',
                    hover === item.id && 'is-hot',
                  )}
                  style={{ '--a': `${angle}deg`, '--i': index } as CSSProperties}
                >
                  <path d={wedgePath(width, PAPER_START, RIB_MAX)} className="vc-progfan-bare" />
                  {item.progressPercent > 0 && (
                    <path d={wedgePath(width, PAPER_START, reach)} className="vc-progfan-paper" />
                  )}
                  <line x1="0" y1="6" x2="0" y2={-RIB_MAX} className="vc-progfan-stick" />
                  <line x1="0" y1="0" x2="0" y2={-RIB_MAX - 6} className="vc-progfan-hit" />
                  <text y={-RIB_MAX - 6} textAnchor="middle" className="vc-progfan-num">
                    {index + 1}
                  </text>
                </g>
              </Link>
            </g>
          );
        })}
        <circle r="7" className="vc-progfan-hub" />
      </svg>
      <figcaption
        className="grid min-h-[3rem] justify-items-center text-center text-sm"
        aria-live="polite"
      >
        {shown ? (
          <>
            <span className="font-semibold">
              {items.indexOf(shown) + 1}. {shown.title}
            </span>
            <span className="text-ink-muted">
              {shown.progressPercent}% · {formatThousands(shown.quantity)} chiếc · hạn{' '}
              {formatCalendarDate(shown.committedDate)}
              {shown.isOverdue ? ' · trễ hạn' : ''}
            </span>
          </>
        ) : (
          <span className="text-ink-muted">
            {items.length}
            {more ? '+' : ''} phần việc · trung bình {average}% · giấy dán tới đâu, việc xong tới đó
          </span>
        )}
      </figcaption>
    </figure>
  );
}
