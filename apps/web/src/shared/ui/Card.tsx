// Thẻ dùng chung (FR-MEDIA-09). Thẻ trong lưới đặt ảnh ở CardMedia (≥ 60% diện tích thẻ), chữ ở CardBody.
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';
import type { StatusTone } from './status';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Thẻ bấm được (cả thẻ là một liên kết): nổi lên khi rê chuột */
  interactive?: boolean;
  /** Thẻ dạng khối nội dung (form, chi tiết): có sẵn khoảng đệm */
  padded?: boolean;
  as?: 'div' | 'article' | 'section' | 'li';
  /** Màu trạng thái: vạch trái và góc giấy nhuộm nhẹ (05-ui-spec §2.6). `urgent`: việc đang chờ chính người xem. */
  accent?: StatusTone | 'urgent';
}

export function Card({
  interactive,
  padded,
  accent,
  as: Tag = 'div',
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <Tag
      className={cn(
        'vc-paper min-w-0 overflow-hidden rounded-card border border-paper-edge bg-paper-light shadow-card',
        interactive &&
          'vc-reveal motion-safe:transition motion-safe:duration-base motion-safe:hover:-translate-y-0.5 hover:shadow-raised focus-within:shadow-raised',
        padded && 'p-4 sm:p-6',
        accent && `vc-card-accent is-${accent}`,
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/** Vùng ảnh của thẻ: tỉ lệ cố định để mọi thẻ trong một lưới đều nhau, ảnh cắt giữa không méo */
export function CardMedia({
  ratio = '4/3',
  children,
  className,
}: {
  ratio?: '1/1' | '4/3' | '3/2' | '16/9';
  children: ReactNode;
  className?: string;
}) {
  const aspect = {
    '1/1': 'aspect-square',
    '4/3': 'aspect-[4/3]',
    '3/2': 'aspect-[3/2]',
    '16/9': 'aspect-video',
  }[ratio];
  return (
    <div className={cn('relative overflow-hidden bg-paper-dark', aspect, className)}>
      {children}
    </div>
  );
}

export function CardBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('flex min-w-0 flex-col gap-1 p-3 sm:p-4', className)}>{children}</div>;
}
