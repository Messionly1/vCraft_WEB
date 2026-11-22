import { API_BASE, ApiError, apiFetch, refreshSession, tokenStore, type Schemas } from './client';

export type UploadFn = (
  files: File[],
  context: Schemas['MediaContext'],
  onProgress: (loaded: number, total: number) => void,
  signal: AbortSignal,
) => Promise<Schemas['UploadFileResult'][]>;

function sendUpload(
  form: FormData,
  onProgress: Parameters<UploadFn>[2],
  signal: AbortSignal,
): Promise<Schemas['UploadFileResult'][]> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    const removeAbortListener = () => signal.removeEventListener('abort', abort);

    xhr.open('POST', `${API_BASE}/media`);
    xhr.responseType = 'json';
    xhr.setRequestHeader('Accept', 'application/json');
    const token = tokenStore.get();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (event) => onProgress(event.loaded, event.total);
    xhr.upload.onload = (event) => onProgress(event.loaded, event.total);
    xhr.onload = () => {
      const body = xhr.response as
        (Partial<Schemas['UploadResult']> & Partial<Schemas['Error']>) | null;
      if (xhr.status >= 200 && xhr.status < 300 && Array.isArray(body?.results)) {
        resolve(body.results);
      } else {
        reject(
          new ApiError(
            xhr.status,
            body?.code ?? 'ERR-SYS-03',
            body?.message ?? 'Không tải được ảnh. Vui lòng thử lại.',
            body?.details,
          ),
        );
      }
    };
    xhr.onerror = () => reject(new TypeError('Failed to upload files'));
    xhr.onabort = () => reject(signal.reason ?? new DOMException('Upload aborted', 'AbortError'));
    xhr.onloadend = removeAbortListener;
    signal.addEventListener('abort', abort, { once: true });
    try {
      xhr.send(form);
    } catch (error) {
      removeAbortListener();
      reject(error);
    }
  });
}

export const uploadMedia: UploadFn = async (files, context, onProgress, signal) => {
  const form = new FormData();
  form.append('context', context);
  for (const file of files) form.append('files', file);

  try {
    return await sendUpload(form, onProgress, signal);
  } catch (error) {
    signal.throwIfAborted();
    if (!(error instanceof ApiError) || error.status !== 401 || !(await refreshSession())) {
      throw error;
    }
    signal.throwIfAborted();
    onProgress(0, 0);
    return sendUpload(form, onProgress, signal);
  }
};

export function deleteUnattachedMedia(mediaId: string): Promise<void> {
  return apiFetch<void>(`/media/${encodeURIComponent(mediaId)}`, { method: 'DELETE' });
}
