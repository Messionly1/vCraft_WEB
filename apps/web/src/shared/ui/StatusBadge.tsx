// Nhãn trạng thái thống nhất (FR-MEDIA-09). Dùng: <StatusBadge kind="batch" status={batch.status} />
import { cn } from './cn';
import { statusInfo, TONE_CLASSES, type StatusKind, type StatusOf } from './status';

export interface StatusBadgeProps<K extends StatusKind> {
  kind: K;
  status: StatusOf<K>;
  className?: string;
}

export function StatusBadge<K extends StatusKind>(
  props:
    StatusBadgeProps<K> | { label: string; tone: keyof typeof TONE_CLASSES; className?: string },
) {
  const { label, tone } = 'label' in props ? props : statusInfo(props.kind, props.status);
  return (
    <span
      className={cn(
        'inline-flex w-fit max-w-full items-center gap-1.5 break-words rounded-pill px-2.5 py-0.5 text-xs font-semibold',
        TONE_CLASSES[tone],
        props.className,
      )}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-pill bg-current" />
      <span className="min-w-0">{label}</span>
    </span>
  );
}
