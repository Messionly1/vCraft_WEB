// Hộp xác nhận dùng chung (FR-MEDIA-09, NFR-14, ui-spec §3), thay window.confirm.
// Dùng: const confirm = useConfirm(); if (!(await confirm({ message: 'Xóa?', tone: 'danger' }))) return;
// Thẻ <dialog> gốc mở bằng showModal(): trình duyệt tự khóa tiêu điểm trong hộp, Esc là Hủy,
// đóng xong trả tiêu điểm về nút đã mở hộp.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Button } from './Button';

export interface ConfirmOptions {
  message: string;
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger": thao tác xóa / rút / bỏ thay đổi, nút xác nhận màu cảnh báo */
  tone?: 'primary' | 'danger';
}

export type ConfirmFn = (options: ConfirmOptions | string) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<ConfirmOptions | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  // resolve của hộp đang mở. Giữ ngoài state để hàm cập nhật setOpen là hàm thuần
  // (StrictMode chạy hàm cập nhật 2 lần).
  const pendingRef = useRef<((value: boolean) => void) | null>(null);

  const settle = useCallback((value: boolean) => {
    const resolve = pendingRef.current;
    pendingRef.current = null;
    resolve?.(value);
  }, []);

  const confirm = useCallback<ConfirmFn>(
    (options) => {
      const normalized = typeof options === 'string' ? { message: options } : options;
      settle(false); // hộp cũ còn mở thì coi như Hủy
      return new Promise<boolean>((resolve) => {
        pendingRef.current = resolve;
        setOpen(normalized);
      });
    },
    [settle],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) dialog.showModal();
  }, [open]);

  // Provider bị gỡ khi hộp còn mở: trả Hủy để nơi gọi không chờ mãi.
  useEffect(() => () => settle(false), [settle]);

  const close = useCallback(
    (value: boolean) => {
      settle(value);
      setOpen(null);
      const dialog = dialogRef.current;
      if (dialog?.open) dialog.close();
    },
    [settle],
  );

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {open && (
        <dialog
          ref={dialogRef}
          aria-labelledby="vc-confirm-title"
          aria-describedby="vc-confirm-message"
          className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-paper-edge bg-paper-light p-0 text-ink shadow-card backdrop:bg-ink/50"
          onCancel={(event) => {
            event.preventDefault();
            close(false);
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) close(false); // bấm ra nền tối
          }}
        >
          <div className="grid gap-4 p-5 sm:p-6">
            <h2 id="vc-confirm-title" className="font-display text-xl font-bold">
              {open.title ?? 'Xác nhận'}
            </h2>
            <p id="vc-confirm-message" className="text-sm [overflow-wrap:anywhere]">
              {open.message}
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" autoFocus onClick={() => close(false)}>
                {open.cancelLabel ?? 'Hủy'}
              </Button>
              <Button
                variant={open.tone === 'danger' ? 'danger' : 'primary'}
                onClick={() => close(true)}
              >
                {open.confirmLabel ?? 'Đồng ý'}
              </Button>
            </div>
          </div>
        </dialog>
      )}
    </ConfirmContext.Provider>
  );
}

/** Hàm mở hộp xác nhận; trả true khi người dùng bấm nút xác nhận */
export function useConfirm(): ConfirmFn {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm phải nằm trong ConfirmProvider');
  return confirm;
}
