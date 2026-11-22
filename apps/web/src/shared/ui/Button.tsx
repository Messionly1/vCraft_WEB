// Nút dùng chung (FR-MEDIA-09, NFR-14). Mọi nút cao ≥ 44 px trừ size "sm" (chỉ dùng trong bảng / thanh công cụ).
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-paper-light shadow-card hover:bg-brand-dark active:bg-brand-800',
  secondary: 'border border-brand bg-paper-light text-brand hover:bg-brand-50 active:bg-brand-100',
  ghost: 'text-brand hover:bg-brand-50 active:bg-brand-100',
  danger: 'bg-accent text-paper-light shadow-card hover:bg-accent-dark',
};

const SIZE: Record<ButtonSize, string> = {
  sm: 'min-h-touch px-3 text-sm sm:min-h-9',
  md: 'min-h-touch px-4 text-sm',
  lg: 'min-h-touch px-6 text-base sm:min-h-12',
};

interface StyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

/** Class của nút; dùng khi cần style nút cho phần tử khác */
export function buttonClasses({ variant = 'primary', size = 'md', fullWidth }: StyleOptions = {}) {
  return cn(
    'inline-flex min-w-0 max-w-full select-none items-center justify-center gap-2 break-words text-center [overflow-wrap:anywhere] rounded-control font-semibold',
    'motion-safe:transition-colors motion-safe:duration-fast disabled:cursor-not-allowed disabled:opacity-50',
    VARIANT[variant],
    SIZE[size],
    fullWidth && 'w-full',
  );
}

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="h-4 w-4 motion-safe:animate-spin rounded-pill border-2 border-current border-r-transparent"
    />
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, StyleOptions {
  /** Đang gửi: khóa nút, hiện vòng quay, giữ nguyên nhãn để nút không đổi kích thước */
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant,
  size,
  fullWidth,
  loading = false,
  icon,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonClasses({ variant, size, fullWidth }), className)}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  );
}

export interface ButtonLinkProps extends LinkProps, StyleOptions {
  icon?: ReactNode;
}

/** Liên kết điều hướng nội bộ có hình dạng nút (không tải lại trang, NFR-19.1) */
export function ButtonLink({
  variant,
  size,
  fullWidth,
  icon,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={cn(buttonClasses({ variant, size, fullWidth }), className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
