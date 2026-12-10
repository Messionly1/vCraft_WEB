// Mẫu quạt người mua vừa thiết kế ở trang chủ: hiện ảnh, cho đính kèm vào yêu cầu (RFQ_ATTACHMENT).
import { useState } from 'react';
import type { Schemas } from '../../shared/api/client';
import { uploadMedia } from '../../shared/api/media';
import { Button, ErrorBanner } from '../../shared/ui';
import { clearDraft, draftFile, type DesignDraft } from '../../shared/lib/designDraft';

export function DesignDraftCard({
  draft,
  canAttach,
  onAttached,
  onDismiss,
}: {
  draft: DesignDraft;
  /** False when the five attachment slots are full. */
  canAttach: boolean;
  onAttached: (media: Schemas['MediaInput'], image: Schemas['ImageRef']) => void;
  onDismiss: () => void;
}) {
  const [state, setState] = useState<'idle' | 'uploading' | 'done'>('idle');
  const [error, setError] = useState<unknown>();

  const attach = async () => {
    setState('uploading');
    setError(undefined);
    try {
      const [result] = await uploadMedia(
        [draftFile(draft)],
        'RFQ_ATTACHMENT',
        () => undefined,
        new AbortController().signal,
      );
      const media = result?.ok ? result.media : undefined;
      if (!media?.image) throw result?.error ?? new Error('Không tải được ảnh mẫu.');
      onAttached({ mediaId: media.id, alt: 'Ảnh mẫu quạt thiết kế trên vCraft' }, media.image);
      clearDraft();
      setState('done');
    } catch (caught) {
      setError(caught);
      setState('idle');
    }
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
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                clearDraft();
                onDismiss();
              }}
            >
              Bỏ mẫu
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
