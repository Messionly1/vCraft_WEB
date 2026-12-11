// Chọn nhanh một giá trị hay dùng cho ô nhập (ngày, số lượng): một hàng chip nhỏ dưới ô.
// Chip đang khớp giá trị hiện tại được tô, nên người dùng thấy ngay mình đã chọn mốc nào.
import { cn } from './cn';

export type QuickPick = { label: string; value: string };

export function QuickPicks({
  picks,
  value,
  onPick,
  label,
  className,
}: {
  picks: QuickPick[];
  value: string;
  onPick: (value: string) => void;
  /** Accessible name of the group, e.g. "Chọn nhanh hạn nhận báo giá" */
  label: string;
  className?: string;
}) {
  if (picks.length === 0) return null;
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap gap-1.5', className)}>
      {picks.map((pick) => {
        const active = pick.value === value;
        return (
          <button
            key={pick.label}
            type="button"
            aria-pressed={active}
            onClick={() => onPick(pick.value)}
            className={cn(
              'inline-flex min-h-touch items-center rounded-full border px-3 text-xs font-semibold transition-colors sm:min-h-8',
              active
                ? 'border-accent bg-accent text-paper-light'
                : 'border-paper-edge bg-paper-light text-ink-muted hover:border-accent hover:text-accent-dark',
            )}
          >
            {pick.label}
          </button>
        );
      })}
    </div>
  );
}
