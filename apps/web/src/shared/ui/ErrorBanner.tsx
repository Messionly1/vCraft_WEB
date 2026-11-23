// Thông báo lỗi của cả khối / cả trang (NFR-18.2 trạng thái lỗi). Lỗi tại từng trường dùng FormField.
// Nhận thẳng lỗi bắt được từ apiFetch: ApiError có `message` tiếng Việt từ máy chủ (SRS §10).
import { useEffect, type ReactNode } from 'react';
import { ApiError } from '../api/client';
import { Button } from './Button';
import { cn } from './cn';

const FALLBACK = 'Đã có lỗi xảy ra. Vui lòng thử lại.';
const NETWORK = 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng rồi thử lại.';

/**
 * fetch / XHR thất bại do mạng ném TypeError với thông điệp riêng của từng trình duyệt. Chỉ nhận diện các
 * thông điệp này; TypeError khác là lỗi lập trình (vd. đọc thuộc tính của undefined) và không được che thành
 * "lỗi mạng".
 */
const NETWORK_ERROR =
  /failed to fetch|networkerror|network request failed|load failed|failed to upload|network error/i;

export function isNetworkError(error: unknown): boolean {
  return error instanceof TypeError && NETWORK_ERROR.test(error.message);
}

/** Lỗi lập trình (không phải lỗi API, không phải lỗi mạng): hiện câu chung nhưng cần ghi console để debug */
export function isUnexpectedError(error: unknown): error is Error {
  return error instanceof Error && !(error instanceof ApiError) && !isNetworkError(error);
}

/** Thông điệp hiển thị cho một lỗi bất kỳ (ApiError → message của máy chủ; lỗi mạng → câu chung). Hàm thuần */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message || FALLBACK;
  if (isNetworkError(error)) return NETWORK;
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
  action?: ReactNode;
}

export function ErrorBanner({ error, title, onRetry, className, action }: ErrorBannerProps) {
  const code = error instanceof ApiError ? error.code : undefined;
  // Ghi console một lần mỗi khi lỗi đổi, không ghi trong lúc render (StrictMode render 2 lần)
  useEffect(() => {
    if (isUnexpectedError(error)) console.error(error);
  }, [error]);
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col gap-3 rounded-card border border-danger/30 bg-danger-soft p-4 text-sm',
        'motion-safe:animate-fade-in sm:flex-row sm:flex-wrap sm:items-center',
        className,
      )}
    >
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        {title && <p className="font-semibold text-danger">{title}</p>}
        <p className="text-ink">{errorMessage(error)}</p>
        {code && <p className="mt-1 text-xs text-danger">Mã lỗi: {code}</p>}
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} className="self-start sm:self-auto">
          Thử lại
        </Button>
      )}
      {action}
    </div>
  );
}
