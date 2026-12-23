import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError } from '../../shared/api/client';
import type { ProfileStatus } from './api';
import { PageHeader } from '../../shared/ui/PageHeader';

export const panel = 'rounded-card border border-paper-edge bg-paper-light p-5 shadow-card sm:p-6';
export const input =
  'min-h-touch w-full rounded-md border border-ink-muted/50 bg-white px-3 py-2 focus:outline-brand';
export const primary =
  'inline-flex min-h-touch items-center justify-center rounded-md bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-dark disabled:opacity-50';
export const secondary =
  'inline-flex min-h-touch items-center justify-center rounded-md border border-brand px-4 py-2 font-medium text-brand-dark disabled:opacity-50';
export const heading = 'mb-4 text-lg font-semibold';
export const statusLabels: Record<ProfileStatus, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
};

export function Badge({ status }: { status: ProfileStatus }) {
  const color = {
    PENDING: 'bg-paper-dark text-brand-dark',
    APPROVED: 'bg-green-100 text-green-900',
    REJECTED: 'bg-red-50 text-accent',
  };
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${color[status]}`}
    >
      {statusLabels[status]}
    </span>
  );
}

export function Page({
  title,
  description,
  eyebrow = 'Quản trị làng nghề',
  children,
}: {
  title: string;
  description?: ReactNode;
  /** Small line above the title; the artisan's own profile page is not an admin page. */
  eyebrow?: string;
  children: ReactNode;
}) {
  return (
    // Cùng khung max-w-page và lề sm:px-6 với các khu làm việc khác, để mép trái thẳng với header.
    <section className="mx-auto w-full max-w-page space-y-5 px-4 py-8 sm:px-6 sm:py-12">
      <PageHeader eyebrow={eyebrow} title={title} description={description} className="pb-0" />
      {children}
    </section>
  );
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError && error.message
    ? error.message
    : 'Không thể kết nối. Vui lòng thử lại.';
}

type RequestState<T> = { data: T; error?: never } | { data?: never; error: string };

export function useRequest<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    load: typeof load;
    attempt: number;
    state: RequestState<T>;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    function finish(state: RequestState<T>) {
      if (!controller.signal.aborted) setResult({ load, attempt, state });
    }
    void load(controller.signal).then(
      (data) => finish({ data }),
      (err) => finish({ error: errorMessage(err) }),
    );
    return () => controller.abort();
  }, [load, attempt]);
  const state = result?.load === load && result.attempt === attempt ? result.state : undefined;
  return { data: state?.data, error: state?.error, reload: () => setAttempt((n) => n + 1) };
}

export function RequestStatus({ error, reload }: { error?: string; reload: () => void }) {
  return error ? (
    <div className={panel} role="alert">
      <p className="mb-3 text-accent">{error}</p>
      <button className={secondary} onClick={reload}>
        Thử lại
      </button>
    </div>
  ) : (
    <p role="status" className="text-ink-muted">
      Đang tải…
    </p>
  );
}

export function Modal({
  title,
  close,
  busy,
  children,
}: {
  title: string;
  close: () => void;
  busy?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      className="max-h-[90vh] w-[min(90vw,48rem)] overflow-auto rounded-xl bg-white p-6 text-ink backdrop:bg-ink/60"
    >
      <h2 className={heading}>{title}</h2>
      {children}
    </dialog>
  );
}
