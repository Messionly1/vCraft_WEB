import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from 'react';
import { ApiError, type Schemas } from '../../shared/api/client';
import { fieldErrors } from '../../shared/api/formErrors';
import { Button, ErrorBanner, ImageUploader, useConfirm, useToast } from '../../shared/ui';

export type Showroom = Schemas['MyShowroom'];
export type MediaInput = Schemas['MediaInput'];
export type Fields = Record<string, string>;

function validationFields(error: unknown): Fields {
  const fields = fieldErrors(error);
  if (!(error instanceof ApiError) || !Array.isArray(error.details?.fields)) return fields;

  for (const entry of error.details.fields) {
    if (typeof entry?.field !== 'string' || typeof entry.message !== 'string') continue;
    const path = entry.field.replace(/\[(\d+)\]/g, '.$1');
    fields[path] ??= entry.message;
  }
  return fields;
}

export const EditorContext = createContext<{
  busy: boolean;
  uploading: boolean;
  save: (request: () => Promise<Showroom>) => Promise<Showroom | undefined>;
  trackUpload: (id: string, active: boolean) => void;
  /** Đánh dấu form `id` có thay đổi chưa lưu, để hỏi lại trước khi chuyển thẻ (SCR-21). */
  trackDirty: (id: string, dirty: boolean) => void;
  reload: () => void;
}>(null!);

export function useSave() {
  const editor = useContext(EditorContext);
  const { trackDirty } = editor;
  const formId = useId();
  const [error, setError] = useState<unknown>();
  const [fields, setFields] = useState<Fields>({});
  const [saved, setSaved] = useState(false);
  const toast = useToast();

  async function submit(
    request: () => Promise<Showroom>,
    onSaved?: (value: Showroom) => void,
    validation: Fields = {},
  ) {
    if (editor.busy || editor.uploading) return;
    setFields(validation);
    setError(undefined);
    setSaved(false);
    if (Object.keys(validation).length) return;

    try {
      const showroom = await editor.save(request);
      if (!showroom) return;
      onSaved?.(showroom);
      trackDirty(formId, false);
      setSaved(true);
      toast.success('Đã lưu showroom');
    } catch (caught) {
      setFields(validationFields(caught));
      setError(caught);
    }
  }

  useEffect(() => () => trackDirty(formId, false), [trackDirty, formId]);

  // Mọi thẻ gọi clearField khi người dùng sửa một trường
  function clearField(...names: string[]) {
    trackDirty(formId, true);
    setFields((previous) => {
      const next = { ...previous };
      for (const name of names) delete next[name];
      return next;
    });
    setSaved(false);
  }

  return { ...editor, error, fields, saved, submit, clearField };
}

export function SaveForm({
  form,
  label,
  onSubmit,
  children,
  inlineError,
}: {
  form: ReturnType<typeof useSave>;
  label: string;
  onSubmit: () => void;
  children: ReactNode;
  inlineError?: string;
}) {
  const askConfirm = useConfirm();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  const code = form.error instanceof ApiError ? form.error.code : undefined;
  return (
    <form noValidate onSubmit={submit}>
      <fieldset disabled={form.busy} className="grid min-w-0 gap-4">
        {form.error != null && (!inlineError || code !== inlineError) && (
          <ErrorBanner error={form.error} />
        )}
        {code === 'ERR-SYS-04' && (
          <div>
            <Button
              variant="secondary"
              onClick={async () => {
                if (
                  await askConfirm({
                    message: 'Tải dữ liệu mới nhất? Các thay đổi chưa lưu sẽ bị bỏ.',
                    confirmLabel: 'Tải bản mới',
                    tone: 'danger',
                  })
                )
                  form.reload();
              }}
            >
              Tải dữ liệu mới nhất
            </Button>
          </div>
        )}
        {children}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={form.uploading}>
            {form.uploading ? 'Đang tải ảnh…' : label}
          </Button>
          {form.saved && (
            <p role="status" className="text-sm text-success">
              Đã lưu thay đổi.
            </p>
          )}
        </div>
      </fieldset>
    </form>
  );
}

export function toMediaInputs(images: Schemas['ImageRef'][] = []): MediaInput[] {
  return images.map(({ id, alt }) => ({ mediaId: id, alt }));
}

export function FieldGroup({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  const errorId = useId();
  return (
    <fieldset className="grid min-w-0 gap-2" aria-describedby={error ? errorId : undefined}>
      <legend className="mb-2 text-sm font-medium text-ink">{label}</legend>
      {children}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function ShowroomImages({
  label,
  error,
  ...props
}: Omit<ComponentProps<typeof ImageUploader>, 'context' | 'onUploadingChange'> & {
  label: string;
  error?: string;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const { busy, trackUpload } = useContext(EditorContext);
  useEffect(() => () => trackUpload(id, false), [id, trackUpload]);
  const onUploadingChange = useCallback(
    (active: boolean) => trackUpload(id, active),
    [id, trackUpload],
  );

  return (
    <div
      role={error ? 'group' : undefined}
      aria-label={error ? label : undefined}
      aria-describedby={error ? errorId : undefined}
      className={busy ? 'pointer-events-none' : undefined}
    >
      {error && (
        <p id={errorId} role="alert" className="mb-2 text-sm text-danger">
          {error}
        </p>
      )}
      <ImageUploader
        {...props}
        context="SHOWROOM"
        onUploadingChange={onUploadingChange}
        label={label}
      />
    </div>
  );
}
