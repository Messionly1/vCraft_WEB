// Thông báo ngắn sau một thao tác (docs/05-ui-spec.md §3): con dấu son đóng xuống giấy, tự ẩn sau 3,5 giây.
// Dùng: const toast = useToast(); toast.success('Đã lưu showroom'); toast.error('Không lưu được').
// Toast chỉ là lời nhắc thêm: thông báo lỗi / thành công chính vẫn phải hiện ngay trong trang.
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { cn } from './cn';

export type ToastTone = 'success' | 'error';

export interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
}

export interface ToastApi {
  success(message: string): void;
  error(message: string): void;
}

export const TOAST_LIMIT = 3;
export const TOAST_MS = 3500;

const ToastContext = createContext<ToastApi | null>(null);

/** Newest last, at most TOAST_LIMIT on screen. */
export function pushToast(list: ToastItem[], item: ToastItem, limit = TOAST_LIMIT): ToastItem[] {
  return [...list, item].slice(-limit);
}

function Seal({ tone }: { tone: ToastTone }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'vc-toast-seal grid size-10 shrink-0 place-items-center rounded-control border-2 font-display text-[0.7rem] font-bold leading-none',
        tone === 'success' ? 'border-accent text-accent-dark' : 'border-ink text-ink',
      )}
    >
      {tone === 'success' ? (
        <>
          Đã
          <br />
          xong
        </>
      ) : (
        '!'
      )}
    </span>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    window.clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((list) => list.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback(
    (tone: ToastTone, message: string) => {
      const id = nextId.current++;
      setToasts((list) => pushToast(list, { id, tone, message }));
      timers.current.set(
        id,
        window.setTimeout(() => dismiss(id), TOAST_MS),
      );
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (message) => show('success', message),
      error: (message) => show('error', message),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 [body:has([data-dock-bar])_&]:bottom-[5.5rem] lg:[body:has([data-dock-bar])_&]:bottom-4 flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.tone === 'error' ? 'alert' : undefined}
            className="vc-toast pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-card border border-paper-edge bg-paper-light py-2 pl-3 pr-1 shadow-raised"
          >
            <Seal tone={toast.tone} />
            <p className="min-w-0 flex-1 break-words text-sm font-semibold text-ink">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Đóng thông báo"
              className="grid min-h-touch min-w-touch place-items-center rounded-control text-ink-muted hover:bg-paper-dark hover:text-ink"
            >
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path
                  d="M3 3l10 10M13 3L3 13"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const noop: ToastApi = { success: () => undefined, error: () => undefined };

/** Outside a ToastProvider (unit tests of a page) toasts are silently dropped. */
export function useToast(): ToastApi {
  return useContext(ToastContext) ?? noop;
}
