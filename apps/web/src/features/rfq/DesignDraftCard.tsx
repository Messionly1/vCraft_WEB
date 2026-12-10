// Mẫu quạt người mua vừa thiết kế ở trang chủ: hiện ảnh, cho đính kèm vào yêu cầu (RFQ_ATTACHMENT).
import { useEffect, useRef, useState } from 'react';
import type { Schemas } from '../../shared/api/client';
import { uploadMedia } from '../../shared/api/media';
import { Button, ErrorBanner } from '../../shared/ui';
import { clearDraft, draftFile, type DesignDraft } from '../../shared/lib/designDraft';

export function DesignDraftCard({
  draft,
  canAttach,
  onAttached,
  onDismiss,
  onUploadingChange,
}: {
  draft: DesignDraft;
  /** False when no attachment slot is free (counting files still uploading). */
  canAttach: boolean;
  onAttached: (media: Schemas['MediaInput'], image: Schemas['ImageRef']) => void;
  onDismiss: () => void;
  /** The form blocks Save / Publish while this is true. */
  onUploadingChange: (uploading: boolean) => void;
}) {
  const [state, setState] = useState<'idle' | 'uploading' | 'done'>('idle');
  const [error, setError] = useState<unknown>();
  const upload = useRef<AbortController | null>(null);

  // Leaving the page cancels an upload in flight; its result must not reach a form that is gone.
  useEffect(
    () => () => {
      upload.current?.abort();
    },
    [],
  );

  const setUploading = (value: boolean) => {
    setState(value ? 'uploading' : 'idle');
    onUploadingChange(value);
  };

  const attach = async () => {
    if (!canAttach || upload.current) return;
    const controller = new AbortController();
    upload.current = controller;
    setUploading(true);
    setError(undefined);
    try {
      const [result] = await uploadMedia(
        [draftFile(draft)],
        'RFQ_ATTACHMENT',
        () => undefined,
        controller.signal,
      );
      // Dismissed (or unmounted) while uploading: drop the result.
      if (controller.signal.aborted) return;
      const media = result?.ok ? result.media : undefined;
      if (!media?.image) throw result?.error ?? new Error('Không tải được ảnh mẫu.');
      onAttached({ mediaId: media.id, alt: 'Ảnh mẫu quạt thiết kế trên vCraft' }, media.image);
      clearDraft();
      setState('done');
      onUploadingChange(false);
    } catch (caught) {
      if (controller.signal.aborted) return;
      setError(caught);
      setUploading(false);
    } finally {
      if (upload.current === controller) upload.current = null;
    }
  };

  const dismiss = () => {
    const pending = upload.current;
    upload.current = null;
    pending?.abort();
    if (pending) onUploadingChange(false);
    clearDraft();
    onDismiss();
  };

  return (
    <section
      aria-labelledby="design-draft-title"
      className="grid gap-3 rounded-card border border-brand-200 bg-brand-50 p-4 sm:grid-cols-[10rem_minmax(0,1fr)]"
    >
      <img
        src={draft.image}
        alt="Mẫu quạt bạn vừa thiết kế"
        className="aspect-[5/4] w-full rounded-control border border-paper-edge object-cover"
      />
      <div className="grid min-w-0 content-start gap-2">
        <h2 id="design-draft-title" className="font-semibold">
          Mẫu quạt bạn vừa thiết kế
        </h2>
        <p className="text-sm text-ink-muted">
          Mô tả bên dưới đã được điền theo mẫu này; bạn có thể sửa thêm.
        </p>
        {error !== undefined && <ErrorBanner error={error} />}
        <div className="flex flex-wrap gap-2">
          {state === 'done' ? (
            <p className="text-sm font-medium text-success">Đã đính kèm ảnh mẫu.</p>
          ) : (
            <Button
              type="button"
              variant="secondary"
              loading={state === 'uploading'}
              disabled={!canAttach}
              onClick={() => void attach()}
            >
              Đính kèm ảnh mẫu
            </Button>
          )}
          {state !== 'done' && (
            <Button type="button" variant="ghost" onClick={dismiss}>
              {state === 'uploading' ? 'Hủy và bỏ mẫu' : 'Bỏ mẫu'}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
