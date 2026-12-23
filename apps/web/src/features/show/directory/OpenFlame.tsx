// Nhãn "Đang mở cửa" có ngọn lửa bếp lò bập bùng (tĩnh khi người dùng chọn giảm chuyển động).
import { cn } from '../../../shared/ui';
import './directory.css';

export function OpenFlame({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill bg-accent-50 px-2.5 py-1 text-xs font-semibold text-accent-dark',
        className,
      )}
    >
      <svg viewBox="0 0 12 16" width="10" height="14" aria-hidden="true" className="vc-flame">
        <path
          d="M6 0C7 4 11 6 11 10.5A5 5 0 0 1 1 10.5C1 8 3 7 3.5 4.5C5 6 5 7.5 6 8C6.5 6 5.5 3 6 0Z"
          fill="#E35D4F"
        />
        <path d="M6 7C6.5 9 8.5 10 8.5 12A2.5 2.5 0 0 1 3.5 12C3.5 10.5 5 10 6 7Z" fill="#F6CF5A" />
      </svg>
      Đang mở cửa
    </span>
  );
}
