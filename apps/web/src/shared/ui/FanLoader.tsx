import { cn } from './cn';

// Biểu tượng "đang tải" của vCraft: chiếc quạt nhỏ xòe ra rồi gập lại (docs/05-ui-spec.md §3).
// Keyframes `vc-fan-rib` ở index.css; khi bật giảm chuyển động thì quạt đứng yên ở trạng thái mở.
const RIBS = [-60, -30, 0, 30, 60];

export interface FanLoaderProps {
  /** Cạnh của biểu tượng, px. */
  size?: number;
  /** Nhãn cho trình đọc màn hình; bỏ trống khi phần tử cha đã có nhãn. */
  label?: string;
  className?: string;
}

export function FanLoader({ size = 24, label, className }: FanLoaderProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={cn('shrink-0', className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
    >
      {RIBS.map((angle, index) => (
        <line
          key={angle}
          x1="12"
          y1="20"
          x2="12"
          y2="7"
          strokeWidth="2"
          className="vc-fan-rib"
          style={{ ['--a' as string]: `${angle}deg`, animationDelay: `${index * 40}ms` }}
        />
      ))}
      <circle cx="12" cy="20" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}
