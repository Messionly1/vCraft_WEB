// Trạng thái trống của danh sách (NFR-18.2): nói rõ vì sao trống và lối đi tiếp.
import type { ReactNode } from 'react';
import { cn } from './cn';

export interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  /** Nút / liên kết hành động, vd. <ButtonLink to="/xuong/san-pham/moi">Tạo sản phẩm</ButtonLink> */
  action?: ReactNode;
  /** Biểu tượng trang trí; mặc định là hình quạt xòe */
  icon?: ReactNode;
  className?: string;
}

function FanIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 text-brand-light" fill="none" aria-hidden="true">
      <path
        d="M24 40 6 18a24 24 0 0 1 36 0L24 40Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M24 40 15 11M24 40V8M24 40l9-29"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function EmptyState({ title, description, action, icon, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-card border border-dashed border-paper-edge',
        'bg-paper-light px-6 py-10 text-center',
        className,
      )}
    >
      {icon ?? <FanIcon />}
      <p className="font-display text-lg font-semibold text-ink">{title}</p>
      {description && <p className="max-w-md text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
