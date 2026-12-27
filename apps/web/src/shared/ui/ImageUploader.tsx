import { useCallback, useEffect, useId, useRef, useState, type DragEvent } from 'react';
import type { Schemas } from '../api/client';
import { deleteUnattachedMedia, uploadMedia, type UploadFn } from '../api/media';
import { Button } from './Button';
import { ErrorBanner, errorMessage } from './ErrorBanner';
import { FormField, Input } from './FormField';
import { ImageFrame } from './ImageFrame';
import { cn } from './cn';
import {
  chunk,
  DEFAULT_ACCEPT,
  isDocumentItem,
  isImageFile,
  itemNoun,
  move,
  splitProgress,
  toMediaInputs,
  validateFile,
  type UploaderItem,
} from './uploader';

export interface ImageUploaderProps {
  context: Schemas['MediaContext'];
  value: Schemas['MediaInput'][];
  initialImages?: Schemas['ImageRef'][];
  onChange(value: Schemas['MediaInput'][]): void;
  /** Images in their current order (local previews included), e.g. for a live preview of the cover. */
  onImagesChange?(images: Schemas['ImageRef'][]): void;
  /** true while any image is still uploading (forms disable Save). */
  onUploadingChange?(uploading: boolean): void;
  onStateChange?: (state: { uploading: number; failed: number }) => void;
  max: number;
  label?: string;
  hint?: string;
  fallbackAlt?: string;
  accept?: string;
  upload?: UploadFn;
  /** On a touch device, also offer "Chụp ảnh": opens the back camera straight away (capture="environment"). */
  camera?: boolean;
}

type SelectedFile = { file: File; key: string };
const MISSING_RESULT = 'Không nhận được kết quả tải ảnh. Vui lòng thử lại.';

function countUploadStates(items: UploaderItem[]) {
  let uploading = 0;
  let failed = 0;
  for (const { status } of items) {
    if (status === 'uploading') uploading++;
    if (status === 'error') failed++;
  }
  return { uploading, failed };
}

function sameInputs(first: Schemas['MediaInput'][], second: Schemas['MediaInput'][]): boolean {
  return (
    first.length === second.length &&
    first.every(
      (item, index) =>
        item.mediaId === second[index]?.mediaId && (item.alt ?? '') === (second[index]?.alt ?? ''),
    )
  );
}

function syncSavedItems(
  items: UploaderItem[],
  value: Schemas['MediaInput'][],
  initialImages: Schemas['ImageRef'][] | undefined,
): UploaderItem[] {
  const existing = new Map(
    items.flatMap((item) =>
      item.status === 'done' && item.media ? [[item.media.id, item] as const] : [],
    ),
  );
  const images = new Map(initialImages?.map((image) => [image.id, image]));
  const saved = value.map(({ mediaId, alt }) => {
    const item = existing.get(mediaId);
    const image = images.get(mediaId);
    if (item) {
      const media = item.media;
      const description = alt ?? '';
      if (media && image && image !== media.image) {
        return { ...item, media: { ...media, image }, alt: description };
      }
      return item.alt === description ? item : { ...item, alt: description };
    }
    const fileName = image?.alt || 'Ảnh đã lưu';
    return {
      key: mediaId,
      fileName,
      status: 'done' as const,
      progress: 100,
      media: { id: mediaId, kind: 'IMAGE' as const, originalName: fileName, sizeBytes: 0, image },
      alt: alt ?? '',
    };
  });

  const savedIds = new Set(value.map(({ mediaId }) => mediaId));
  const orderedSaved = saved.values();
  const next: UploaderItem[] = [];
  for (const item of items) {
    if (item.status !== 'done') {
      next.push(item);
    } else if (item.media && savedIds.has(item.media.id)) {
      // Only retained images take an existing slot. New images follow the order in value.
      for (const replacement of orderedSaved) {
        next.push(replacement);
        if (replacement.media && existing.has(replacement.media.id)) break;
      }
    }
  }
  next.push(...orderedSaved);
  return next.length === items.length && next.every((item, index) => item === items[index])
    ? items
    : next;
}

/** Biểu tượng nét 20 px cho nút thao tác của từng ảnh (rõ hơn ký tự ↑ ↓ × ở màn hình nhỏ) */
function ActionIcon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

/** What the tile shows: the local preview while uploading, then the stored image. */
function itemImage(item: UploaderItem): Schemas['ImageRef'] | undefined {
  const preview = item.previewUrl;
  return preview
    ? { id: item.key, isPrivate: false, urls: { thumb: preview, medium: preview, large: preview } }
    : item.media?.image;
}

function ItemPreview({ item, fallbackAlt }: { item: UploaderItem; fallbackAlt?: string }) {
  if (isDocumentItem(item)) {
    return (
      <div
        className="flex aspect-square flex-col items-center justify-center gap-2 bg-paper-dark text-ink-muted"
        role="img"
        aria-label={`Tệp ${item.fileName}`}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-10 w-10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
          <path d="M14 3v5h5" />
        </svg>
        <span className="text-xs font-semibold uppercase tracking-wide">PDF</span>
      </div>
    );
  }
  const image = itemImage(item);
  return (
    <ImageFrame
      image={image && { ...image, alt: item.alt || undefined }}
      alt={fallbackAlt ?? item.fileName}
      variant="thumb"
      ratio="1/1"
    />
  );
}

export function ImageUploader({
  context,
  value,
  initialImages,
  onChange,
  onImagesChange,
  onUploadingChange,
  onStateChange,
  max,
  label = 'Ảnh',
  hint,
  fallbackAlt,
  accept = DEFAULT_ACCEPT,
  upload = uploadMedia,
  camera = false,
}: ImageUploaderProps) {
  const noun = itemNoun(accept);
  const labelId = useId();
  const hintId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  // Coarse pointer = phone / tablet: there the capture attribute opens the camera instead of the file picker.
  const [touch] = useState(
    () =>
      typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches ?? false),
  );
  const [items, setItems] = useState(() => syncSavedItems([], value, initialImages));
  const uploading = items.some((item) => item.status === 'uploading');
  useEffect(() => onUploadingChange?.(uploading), [onUploadingChange, uploading]);
  useEffect(() => {
    if (!onImagesChange) return;
    onImagesChange(
      items.flatMap((item) => {
        const image = item.status === 'error' || isDocumentItem(item) ? undefined : itemImage(item);
        return image ? [{ ...image, alt: item.alt || undefined }] : [];
      }),
    );
  }, [items, onImagesChange]);
  const currentItems = useRef(items);
  const onValueChange = useRef(onChange);
  const onUploadStateChange = useRef(onStateChange);
  const requests = useRef(new Set<AbortController>());
  const objectUrls = useRef(new Set<string>());
  const newMediaIds = useRef(new Set<string>());
  const nextKey = useRef(0);
  const draggedKey = useRef<string>();
  const dragDepth = useRef(0);
  const [limitMessage, setLimitMessage] = useState<string>();
  const [draggingFiles, setDraggingFiles] = useState(false);

  const changeItems = useCallback((next: UploaderItem[], notify = true) => {
    const previous = currentItems.current;
    if (next === previous) return;
    currentItems.current = next;
    setItems(next);
    if (notify) {
      const previousInputs = toMediaInputs(previous);
      const nextInputs = toMediaInputs(next);
      if (!sameInputs(previousInputs, nextInputs)) onValueChange.current(nextInputs);
    }
    if (onUploadStateChange.current) {
      const before = countUploadStates(previous);
      const after = countUploadStates(next);
      if (before.uploading !== after.uploading || before.failed !== after.failed) {
        onUploadStateChange.current(after);
      }
    }
  }, []);

  useEffect(() => {
    onValueChange.current = onChange;
    onUploadStateChange.current = onStateChange;
  }, [onChange, onStateChange]);

  useEffect(() => {
    changeItems(syncSavedItems(currentItems.current, value, initialImages), false);
  }, [changeItems, value, initialImages]);

  useEffect(() => {
    const activeRequests = requests.current;
    const previews = objectUrls.current;
    return () => {
      for (const controller of activeRequests) controller.abort();
      for (const url of previews) URL.revokeObjectURL(url);
      previews.clear();
    };
  }, []);

  function discardPreview(url: string | undefined) {
    if (url && objectUrls.current.delete(url)) URL.revokeObjectURL(url);
  }

  function discardUpload(mediaId: string) {
    void deleteUnattachedMedia(mediaId).catch(() => undefined);
  }

  async function uploadBatches(selected: SelectedFile[]) {
    const controller = new AbortController();
    requests.current.add(controller);
    try {
      for (const batch of chunk(selected, 10)) {
        if (controller.signal.aborted) break;
        const active = new Set(currentItems.current.map(({ key }) => key));
        const pending = batch.filter(({ key }) => active.has(key));
        if (pending.length === 0) continue;
        const files = pending.map(({ file }) => file);
        const sizes = files.map(({ size }) => size);
        const totalFileSize = sizes.reduce((sum, size) => sum + size, 0);
        let results: Schemas['UploadFileResult'][];
        let requestError: string | undefined;
        try {
          results = await upload(
            files,
            context,
            (loaded, total) => {
              if (controller.signal.aborted) return;
              const allSent = total > 0 && loaded >= total;
              const loadedBytes = total > 0 ? (loaded / total) * totalFileSize : loaded;
              const progress = splitProgress(sizes, loadedBytes);
              const byKey = new Map(
                pending.map(({ key }, index) => [key, allSent ? 100 : (progress[index] ?? 0)]),
              );
              changeItems(
                currentItems.current.map((item) => {
                  const percent = byKey.get(item.key);
                  return percent === undefined ? item : { ...item, progress: percent };
                }),
                false,
              );
            },
            controller.signal,
          );
        } catch (error) {
          results = [];
          requestError = errorMessage(error);
        }
        if (controller.signal.aborted) break;

        const visible = new Set(currentItems.current.map(({ key }) => key));
        const byKey = new Map(pending.map(({ key }, index) => [key, results[index]]));
        for (const [key, result] of byKey) {
          if (upload === uploadMedia && result?.ok && result.media) {
            if (visible.has(key)) newMediaIds.current.add(result.media.id);
            else discardUpload(result.media.id);
          }
        }

        changeItems(
          currentItems.current.map((item) => {
            if (!byKey.has(item.key)) return item;
            const result = byKey.get(item.key);
            discardPreview(item.previewUrl);
            if (result?.ok && result.media) {
              return {
                ...item,
                status: 'done',
                media: result.media,
                progress: 100,
                previewUrl: undefined,
              };
            }
            return {
              ...item,
              status: 'error',
              error: result?.error?.message ?? requestError ?? MISSING_RESULT,
              previewUrl: undefined,
            };
          }),
        );
      }
    } finally {
      requests.current.delete(controller);
    }
  }

  function selectFiles(files: File[]) {
    if (files.length === 0) return;
    const occupied = currentItems.current.filter(({ status }) => status !== 'error').length;
    const space = Math.max(0, max - occupied);
    setLimitMessage(files.length > space ? `Mỗi mục tối đa ${max} ${noun}` : undefined);
    const selected: SelectedFile[] = [];
    const added = files.slice(0, space).map((file): UploaderItem => {
      const key = `local-${nextKey.current++}`;
      const error = validateFile(file, accept);
      const isDocument = !isImageFile(file);
      let previewUrl: string | undefined;
      if (!error) {
        if (!isDocument) {
          previewUrl = URL.createObjectURL(file);
          objectUrls.current.add(previewUrl);
        }
        selected.push({ file, key });
      }
      return {
        key,
        fileName: file.name,
        document: isDocument,
        progress: 0,
        alt: '',
        status: error ? 'error' : 'uploading',
        error: error ?? undefined,
        previewUrl,
      };
    });
    if (added.length > 0) changeItems([...currentItems.current, ...added], false);
    if (selected.length > 0) void uploadBatches(selected);
  }

  function removeItem(item: UploaderItem) {
    discardPreview(item.previewUrl);
    if (item.media && newMediaIds.current.delete(item.media.id)) discardUpload(item.media.id);
    changeItems(currentItems.current.filter(({ key }) => key !== item.key));
    setLimitMessage(undefined);
  }

  function moveItem(key: string, to: number) {
    const list = currentItems.current;
    changeItems(
      move(
        list,
        list.findIndex((item) => item.key === key),
        to,
      ),
    );
  }

  function isFileDrag(event: DragEvent): boolean {
    return event.dataTransfer.types.includes('Files');
  }

  function dropFiles(event: DragEvent): boolean {
    const files = event.dataTransfer.files;
    if (!isFileDrag(event) && files.length === 0) return false;
    event.preventDefault();
    dragDepth.current = 0;
    setDraggingFiles(false);
    selectFiles(Array.from(files));
    return true;
  }

  return (
    <div
      className="grid min-w-0 gap-3"
      role="group"
      aria-labelledby={labelId}
      aria-describedby={hint ? hintId : undefined}
    >
      <p id={labelId} className="text-sm font-medium text-ink">
        {label}
      </p>
      {hint && (
        <p id={hintId} className="text-sm text-ink-muted">
          {hint}
        </p>
      )}
      <div
        role="group"
        aria-label={`Thả tệp vào vùng ${label}`}
        className={cn(
          'grid justify-items-start gap-2 rounded-card border border-dashed p-3 motion-safe:transition-colors motion-safe:duration-fast',
          draggingFiles ? 'border-brand bg-brand-50' : 'border-paper-edge',
        )}
        onDragEnter={(event) => {
          if (!isFileDrag(event)) return;
          event.preventDefault();
          dragDepth.current++;
          setDraggingFiles(true);
        }}
        onDragLeave={() => {
          if (dragDepth.current === 0) return;
          dragDepth.current--;
          if (dragDepth.current === 0) setDraggingFiles(false);
        }}
        onDragOver={(event) => {
          if (isFileDrag(event)) event.preventDefault();
        }}
        onDrop={dropFiles}
      >
        <input
          ref={fileInput}
          type="file"
          multiple
          accept={accept}
          hidden
          aria-label={`Chọn tệp cho ${label}`}
          onChange={(event) => {
            selectFiles(Array.from(event.currentTarget.files ?? []));
            event.currentTarget.value = '';
          }}
        />
        <div className="flex flex-wrap gap-2">
          {camera && touch && (
            <>
              <input
                ref={cameraInput}
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                aria-label={`Chụp ảnh cho ${label}`}
                onChange={(event) => {
                  selectFiles(Array.from(event.currentTarget.files ?? []));
                  event.currentTarget.value = '';
                }}
              />
              <Button onClick={() => cameraInput.current?.click()}>Chụp ảnh</Button>
            </>
          )}
          <Button variant="secondary" onClick={() => fileInput.current?.click()}>
            Thêm {noun}
          </Button>
        </div>
        <p className="text-xs text-ink-muted">Hoặc kéo và thả tệp vào đây.</p>
      </div>

      {limitMessage && <ErrorBanner error={limitMessage} />}

      {items.length > 0 && (
        <ul
          aria-label={`Danh sách ${label.toLowerCase()}`}
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
        >
          {items.map((item, index) => (
            <li
              key={item.key}
              className="grid min-w-0 content-start gap-2 rounded-card border border-paper-edge bg-paper-light p-2"
              onDragOver={(event) => {
                if (isFileDrag(event)) {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = 'copy';
                  return;
                }
                if (!draggedKey.current) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
              }}
              onDrop={(event) => {
                if (dropFiles(event)) return;
                if (!draggedKey.current) return;
                event.preventDefault();
                moveItem(draggedKey.current, index);
                draggedKey.current = undefined;
              }}
            >
              <div
                className="relative cursor-grab overflow-hidden rounded-control active:cursor-grabbing"
                draggable
                onDragStart={(event) => {
                  draggedKey.current = item.key;
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('text/plain', item.key);
                }}
                onDragEnd={() => {
                  draggedKey.current = undefined;
                }}
              >
                <ItemPreview item={item} fallbackAlt={fallbackAlt} />
                {index === 0 && !isDocumentItem(item) && (
                  <span className="absolute left-2 top-2 rounded-pill bg-paper-light px-2 py-1 text-xs font-semibold text-brand">
                    Ảnh đại diện
                  </span>
                )}
              </div>
              <p className="break-all text-sm font-medium text-ink">{item.fileName}</p>
              {item.status === 'uploading' && (
                <div className="grid gap-1">
                  <div
                    role="progressbar"
                    aria-label={`Tiến trình tải ${item.fileName}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={item.progress}
                    className="h-2 overflow-hidden rounded-pill bg-paper-dark"
                  >
                    <div className="h-full bg-brand" style={{ width: `${item.progress}%` }} />
                  </div>
                  <p
                    className="text-xs text-ink-muted"
                    role={item.progress === 100 ? 'status' : undefined}
                  >
                    {item.progress === 100 ? 'Đang xử lý…' : `Đang tải ${item.progress}%`}
                  </p>
                </div>
              )}
              {item.error && (
                <p role="alert" className="break-words text-xs font-medium text-danger">
                  {item.error}
                </p>
              )}
              <div className="flex flex-wrap gap-1">
                <Button
                  variant="secondary"
                  className="min-w-touch px-0"
                  aria-label={`Đưa ${noun} ${index + 1} lên`}
                  title="Đưa lên"
                  disabled={index === 0}
                  onClick={() => moveItem(item.key, index - 1)}
                >
                  <ActionIcon d="M12 19V5M5 12l7-7 7 7" />
                </Button>
                <Button
                  variant="secondary"
                  className="min-w-touch px-0"
                  aria-label={`Đưa ${noun} ${index + 1} xuống`}
                  title="Đưa xuống"
                  disabled={index === items.length - 1}
                  onClick={() => moveItem(item.key, index + 1)}
                >
                  <ActionIcon d="M12 5v14M5 12l7 7 7-7" />
                </Button>
                <Button
                  variant="ghost"
                  className="min-w-touch px-0 !text-danger hover:!bg-danger-soft"
                  aria-label={`Xóa ${noun} ${index + 1}`}
                  title={`Xóa ${noun}`}
                  onClick={() => removeItem(item)}
                >
                  <ActionIcon d="M6 6l12 12M18 6L6 18" />
                </Button>
              </div>
              {!isDocumentItem(item) && (
                <FormField label={`Mô tả ảnh ${index + 1}`}>
                  <Input
                    maxLength={150}
                    placeholder="Để trống sẽ dùng tên đối tượng"
                    value={item.alt}
                    onChange={(event) => {
                      const alt = event.currentTarget.value;
                      changeItems(
                        currentItems.current.map((other) =>
                          other.key === item.key ? { ...other, alt } : other,
                        ),
                      );
                    }}
                  />
                </FormField>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
