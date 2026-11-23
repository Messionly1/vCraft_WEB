// Trạng thái trống của danh sách (NFR-18.2): nói rõ vì sao trống và lối đi tiếp.
import type { ReactNode } from 'react';
import { cn } from './cn';
import { Logo } from './Logo';

export interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  /** Nút / liên kết hành động, vd. <ButtonLink to="/xuong/san-pham/moi">Tạo sản phẩm</ButtonLink> */
  action?: ReactNode;
  /** Biểu tượng trang trí; mặc định là hình quạt xòe */
  icon?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, icon, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-card border border-dashed border-paper-edge',
        'min-w-0 bg-paper-light px-6 py-10 text-center [overflow-wrap:anywhere]',
        className,
      )}
    >
      <span aria-hidden="true">
        {icon ?? <Logo variant="mark" size={48} className="text-brand-light" />}
      </span>
      <p className="font-display text-lg font-semibold text-ink">{title}</p>
      {description && <p className="max-w-md text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
