// "Trực tiếp": the page refreshes itself in the background (useLoad liveMs), like a lantern kept lit.
import { cn } from './cn';

export function LiveBadge({
  className,
  label = 'Tự cập nhật',
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-paper-edge bg-paper-light px-2.5 py-0.5 text-xs font-semibold text-ink-muted',
        className,
      )}
      title="Trang tự cập nhật khi có báo giá, tin nhắn hoặc trạng thái mới, không cần tải lại"
    >
      <span aria-hidden="true" className="vc-live-dot" />
      {label}
    </span>
  );
}
