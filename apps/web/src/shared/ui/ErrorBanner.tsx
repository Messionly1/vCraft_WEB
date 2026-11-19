// Thông báo lỗi của cả khối / cả trang (NFR-18.2 trạng thái lỗi). Lỗi tại từng trường dùng FormField.
// Nhận thẳng lỗi bắt được từ apiFetch: ApiError có `message` tiếng Việt từ máy chủ (SRS §10).
import type { ReactNode } from 'react';
import { ApiError } from '../api/client';
import { Button } from './Button';
import { cn } from './cn';

const FALLBACK = 'Đã có lỗi xảy ra. Vui lòng thử lại.';
const NETWORK = 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng rồi thử lại.';

/** Thông điệp hiển thị cho một lỗi bất kỳ (ApiError → message của máy chủ; lỗi mạng → câu chung) */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message || FALLBACK;
  if (error instanceof TypeError) return NETWORK; // fetch thất bại do mạng
  if (typeof error === 'string' && error) return error;
  return FALLBACK;
}

export interface ErrorBannerProps {
  /** Lỗi bắt được (ApiError, Error) hoặc thông điệp sẵn */
  error: unknown;
  title?: ReactNode;
  /** Có thì hiện nút "Thử lại" */
  onRetry?: () => void;
  className?: string;
}

export function ErrorBanner({ error, title, onRetry, className }: ErrorBannerProps) {
  const code = error instanceof ApiError ? error.code : undefined;
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col gap-3 rounded-card border border-danger/30 bg-danger-soft p-4 text-sm',
        'animate-fade-in sm:flex-row sm:items-center',
        className,
      )}
    >
      <div className="flex-1">
        {title && <p className="font-semibold text-danger">{title}</p>}
        <p className="text-ink">{errorMessage(error)}</p>
        {code && <p className="mt-1 text-xs text-ink-muted">Mã lỗi: {code}</p>}
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="self-start sm:self-auto">
          Thử lại
        </Button>
      )}
    </div>
  );
}
