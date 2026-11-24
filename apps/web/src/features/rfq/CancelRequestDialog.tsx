import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, ErrorBanner, FormField, Textarea } from '../../shared/ui';

export function CancelRequestDialog({
  title,
  onClose,
  onConfirm,
}: {
  title: string;
  onClose(): void;
  onConfirm(reason?: string): Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(undefined);
    try {
      await onConfirm(reason.trim() || undefined);
      onClose();
    } catch (caught) {
      setError(caught);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-label={`Hủy yêu cầu ${title}`}
      onCancel={(event) => {
        event.preventDefault();
        if (!submitting) onClose();
      }}
      className="max-h-[90vh] w-[min(90vw,32rem)] overflow-auto rounded-card bg-paper-light p-5 text-ink backdrop:bg-ink/60 sm:p-6"
    >
      <form className="grid gap-4" onSubmit={(event) => void submit(event)}>
        <div>
          <h2 className="font-display text-xl font-bold">Hủy yêu cầu</h2>
          <p className="mt-1 break-words text-sm text-ink-muted">{title}</p>
        </div>
        {error != null && <ErrorBanner error={error} />}
        <FormField label="Lý do hủy" hint="Không bắt buộc, tối đa 500 ký tự">
          <Textarea
            autoFocus
            rows={5}
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </FormField>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" disabled={submitting} onClick={onClose}>
            Quay lại
          </Button>
          <Button type="submit" variant="danger" loading={submitting}>
            Xác nhận hủy
          </Button>
        </div>
      </form>
    </dialog>
  );
}
