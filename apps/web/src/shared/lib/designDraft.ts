// Bản nháp mẫu quạt tự thiết kế (FR-SHOW-11), chuyển từ trang chủ sang trang tạo yêu cầu báo giá
// (FR-RFQ-01) qua sessionStorage. Đặt ở shared/ để RFQ không phụ thuộc thẳng vào module home.

export interface DesignDraft {
  summary: string;
  /** JPEG data URL of the fan, front view. */
  image: string;
}

const KEY = 'vcraft:fan-design';

export function saveDraft(draft: DesignDraft) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function readDraft(): DesignDraft | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<DesignDraft>;
    return typeof value.summary === 'string' &&
      typeof value.image === 'string' &&
      value.image.startsWith('data:image/')
      ? { summary: value.summary, image: value.image }
      : null;
  } catch {
    return null;
  }
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

/** Turn the stored snapshot back into a file for the upload endpoint. */
export function draftFile(draft: DesignDraft) {
  const [head, body = ''] = draft.image.split(',');
  const type = /data:([^;]+)/.exec(head ?? '')?.[1] ?? 'image/jpeg';
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  return new File([bytes], 'mau-quat-vcraft.jpg', { type });
}
