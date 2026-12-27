// "Bến sông phần việc" (đợt UX 35, SCR-30 / SCR-31): bốn trạng thái phần việc là bốn bến dọc dòng sông
// chàm, thuyền chở bó quạt buộc dây son đậu ở bến hiện tại. Khi mở trang chi tiết, thuyền xuôi từ bến
// trước vào bến của mình; khi trạng thái đổi (người mua xác nhận nhận hàng, polling), thuyền đi tiếp.
// Chỉ trang trí: StatusBadge và chữ trên trang vẫn nói đủ trạng thái; nước chỉ chảy khi đang thấy
// (useDecorLive), giảm chuyển động thì thuyền đứng yên ở bến.
import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../../shared/ui/cn';
import { STATUS } from '../../../shared/ui/status';
import { useDecorLive } from '../../../shared/ui/themes/useDecorLive';
import {
  WHARVES,
  boatsShown,
  riverLabel,
  sailFrom,
  wharfIndex,
  type AllotmentStatus,
} from './allotmentRiverMath';
import './allotmentRiver.css';

function Water() {
  return (
    <span aria-hidden="true" className="vc-allot-river-water">
      <svg className="vc-allot-river-flow" viewBox="0 0 240 12" preserveAspectRatio="none">
        <path
          d="M0 6q15-5 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0V12H0Z"
          className="vc-allot-river-wave"
        />
        <path
          d="M0 8q15-4 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0"
          className="vc-allot-river-glint"
        />
      </svg>
    </span>
  );
}

/** Thuyền nan có mui, chở một bó quạt gập buộc dây son. */
const BOAT_SIZE = { sm: 'h-6 w-11', md: 'h-7 w-12', lg: 'h-9 w-16' } as const;

function Boat({
  size = 'lg',
  delivered = false,
}: {
  size?: keyof typeof BOAT_SIZE;
  delivered?: boolean;
}) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 36" className={BOAT_SIZE[size]}>
      {size !== 'sm' && (
        <g className="vc-allot-river-fans">
          <path d="M40 22l3-15 2 .4-1.6 14.8Z" />
          <path d="M43 22l5-13 1.8.8-3.6 12.6Z" />
          <path d="M37 22l1-14 2 .2-.2 13.8Z" />
          <rect x="37.4" y="17" width="10" height="2" rx="1" className="vc-allot-river-tie" />
        </g>
      )}
      <path d="M17 22q9-13 20 0Z" className="vc-allot-river-roof" />
      <path d="M3 21q29 11 58 0l-5 7q-24 8-48 0Z" className="vc-allot-river-hull" />
      <path d="M8 24q24 7 48 0" className="vc-allot-river-rim" />
      {delivered && size === 'lg' && (
        <circle cx="52" cy="10" r="6" className="vc-allot-river-seal" />
      )}
    </svg>
  );
}

function Pier() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 14" className="vc-allot-river-pier">
      <path d="M2 4h20" />
      <path d="M5 4v10M19 4v10" />
    </svg>
  );
}

/** Dòng sông của một phần việc, thuyền đậu ở bến ứng với trạng thái. */
export function AllotmentRiver({
  status,
  isOverdue = false,
  compact = false,
  className,
}: {
  status: AllotmentStatus;
  isOverdue?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const at = wharfIndex(status);
  // The full river sails in from the wharf before; the compact one on list cards just moors.
  const [shown, setShown] = useState(() => (compact ? at : sailFrom(status)));
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(at));
    return () => cancelAnimationFrame(frame);
  }, [at]);
  const live = useDecorLive<HTMLDivElement>();
  const label = riverLabel(status, STATUS.allotment[status].label, isOverdue);
  return (
    <div
      ref={live}
      role="img"
      aria-label={label}
      className={cn('vc-allot-river', compact && 'is-compact', className)}
      style={{ '--at': shown } as CSSProperties}
    >
      <div aria-hidden="true" className="vc-allot-river-lane">
        <span className={cn('vc-allot-river-boat', isOverdue && 'is-late')}>
          <span className="vc-allot-river-bob">
            <Boat size={compact ? 'sm' : 'lg'} delivered={status === 'DELIVERED'} />
          </span>
          {isOverdue && !compact && <span className="vc-allot-river-flag">Trễ hạn</span>}
        </span>
      </div>
      <Water />
      <ol aria-hidden="true" className="vc-allot-river-wharves">
        {WHARVES.map((wharf, index) => (
          <li
            key={wharf.status}
            className={cn(index < at && 'is-passed', index === at && 'is-here')}
          >
            {compact ? (
              <span className="vc-allot-river-dot" />
            ) : (
              <>
                <Pier />
                <span className="vc-allot-river-name">{wharf.name}</span>
                <span className="vc-allot-river-status">
                  {STATUS.allotment[wharf.status].label}
                </span>
              </>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Toàn cảnh các bến: số phần việc đang đậu ở mỗi bến; chạm một bến để lọc danh sách. */
export function AllotmentWharves({
  counts,
  active,
  hrefFor,
  className,
}: {
  counts: Partial<Record<AllotmentStatus, number>>;
  active?: AllotmentStatus;
  hrefFor: (status: AllotmentStatus) => string;
  className?: string;
}) {
  const live = useDecorLive<HTMLElement>();
  return (
    <nav
      ref={live}
      aria-label="Lọc theo bến (trạng thái)"
      className={cn('vc-allot-river is-overview', className)}
    >
      <ul className="vc-allot-river-wharves">
        {WHARVES.map((wharf) => {
          const count = counts[wharf.status];
          const here = wharf.status === active;
          return (
            <li key={wharf.status} className={cn(here && 'is-here')}>
              <Link
                to={hrefFor(wharf.status)}
                aria-current={here ? 'page' : undefined}
                className="vc-allot-river-stop"
              >
                <span aria-hidden="true" className="vc-allot-river-fleet">
                  {Array.from({ length: boatsShown(count ?? 0) }, (_, i) => (
                    <span
                      key={i}
                      className="vc-allot-river-bob"
                      style={{ '--i': i } as CSSProperties}
                    >
                      <Boat size="md" />
                    </span>
                  ))}
                </span>
                <span className="vc-allot-river-count">{count ?? '–'}</span>
                <span className="vc-allot-river-name">{wharf.name}</span>
                <span className="vc-allot-river-status">
                  {STATUS.allotment[wharf.status].label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Water />
    </nav>
  );
}
