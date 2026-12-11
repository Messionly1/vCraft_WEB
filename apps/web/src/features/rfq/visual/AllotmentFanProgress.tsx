import { cn } from '../../../shared/ui/cn';

const RIBS = 10;

export function ribFill(percent: number, index: number) {
  const safe = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  return Math.max(0, Math.min(1, safe / 10 - index));
}

function point(angle: number, radius: number) {
  const radians = ((angle - 90) * Math.PI) / 180;
  return [80 + radius * Math.cos(radians), 83 + radius * Math.sin(radians)] as const;
}

function panel(index: number) {
  const from = -75 + index * 15;
  const to = from + 15;
  const [x1, y1] = point(from, 71);
  const [x2, y2] = point(to, 71);
  return `M80 83L${x1} ${y1}A71 71 0 0 1 ${x2} ${y2}Z`;
}

export function AllotmentFanProgress({
  percent,
  isOverdue = false,
  compact = false,
  className,
}: {
  percent: number;
  isOverdue?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const safe = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  return (
    <div
      className={cn('flex items-center gap-3', className)}
      role="img"
      aria-label={`Tiến độ phần việc do xưởng báo: ${safe} phần trăm${isOverdue ? ', trễ hạn' : ''}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 160 90"
        className={cn('shrink-0 text-brand', compact ? 'h-11 w-20' : 'h-[5.625rem] w-40')}
      >
        {Array.from({ length: RIBS }, (_, index) => (
          <path
            key={index}
            d={panel(index)}
            fill="currentColor"
            className="stroke-paper-edge"
            strokeWidth="1.5"
            opacity={0.14 + 0.86 * ribFill(safe, index)}
          />
        ))}
        <circle cx="80" cy="83" r="5" className="fill-accent" />
      </svg>
      <div className="min-w-0">
        <p
          className={cn(
            'font-display font-semibold text-brand-dark',
            compact ? 'text-lg' : 'text-2xl',
          )}
        >
          {safe}%
        </p>
        <p className="text-xs text-ink-muted">Xưởng báo tiến độ</p>
        {isOverdue && <p className="text-xs font-semibold text-accent">Trễ hạn</p>}
      </div>
    </div>
  );
}
