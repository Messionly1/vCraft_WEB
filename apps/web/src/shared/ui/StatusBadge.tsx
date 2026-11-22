// Nhãn trạng thái thống nhất (FR-MEDIA-09). Dùng: <StatusBadge kind="batch" status={batch.status} />
import { cn } from './cn';
import { statusInfo, TONE_CLASSES, type StatusKind, type StatusOf } from './status';

export interface StatusBadgeProps<K extends StatusKind> {
  kind: K;
  status: StatusOf<K>;
  className?: string;
}

export function StatusBadge<K extends StatusKind>({
  kind,
  status,
  className,
}: StatusBadgeProps<K>) {
  const { label, tone } = statusInfo(kind, status);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-pill px-2.5 py-0.5 text-xs font-semibold',
        TONE_CLASSES[tone],
        className,
      )}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
