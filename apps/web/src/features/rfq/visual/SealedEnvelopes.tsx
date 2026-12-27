// Báo giá kín: người ngoài chỉ thấy các phong bì niêm sáp son, không thấy nội dung (UC-21, D3).
import { cn } from '../../../shared/ui';
import './rfqVisual.css';

const MAX_DRAWN = 8;

export function Envelope({ className, broken }: { className?: string; broken?: boolean }) {
  return (
    <svg
      viewBox="0 0 40 28"
      className={cn('vc-envelope', broken && 'is-broken', className)}
      aria-hidden="true"
      focusable="false"
    >
      <rect x="1" y="1" width="38" height="26" rx="2" className="vc-envelope-paper" />
      <path d="M1.5 2L20 16L38.5 2" className="vc-envelope-flap" />
      <g className="vc-envelope-seal">
        <circle cx="20" cy="15.5" r="5.5" />
        <path d="M17.5 15.5h5M20 13v5" />
      </g>
    </svg>
  );
}

export function SealedEnvelopes({
  count,
  className,
  compact,
}: {
  count: number;
  className?: string;
  compact?: boolean;
}) {
  const drawn = Math.min(count, MAX_DRAWN);
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1', className)}>
      {count > 0 && (
        <span aria-hidden="true" className="flex items-center">
          {Array.from({ length: drawn }, (_, index) => (
            <Envelope
              key={index}
              className={cn(
                compact ? 'h-4 w-6' : 'h-6 w-9',
                index > 0 && (compact ? '-ml-2' : '-ml-3'),
              )}
            />
          ))}
          {count > MAX_DRAWN && (
            <span className="ml-1 text-xs font-semibold text-ink-muted">+{count - MAX_DRAWN}</span>
          )}
        </span>
      )}
      <span className={cn('font-medium', compact ? 'text-sm' : 'font-semibold')}>
        {count === 0 ? 'Chưa có báo giá' : `${count} báo giá đã niêm phong`}
      </span>
    </div>
  );
}
