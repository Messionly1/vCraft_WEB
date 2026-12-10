// Bản nháp mẫu quạt tự thiết kế (FR-SHOW-11), chuyển từ trang chủ sang trang tạo yêu cầu báo giá
// (FR-RFQ-01) qua sessionStorage. Đặt ở shared/ để RFQ không phụ thuộc thẳng vào module home.

export interface DesignDraft {
  summary: string;
  /** JPEG data URL of the fan, front view. */
  image: string;
}

const KEY = 'vcraft:fan-design';
/** A draft older than this is stale (the buyer came back much later): do not prefill the form. */
export const DRAFT_MAX_AGE_MS = 2 * 60 * 60 * 1000;
/** RFQ description is at most 5.000 characters. */
const SUMMARY_MAX = 5000;
/** The snapshot is a ~100 KB JPEG; anything far larger did not come from the fan studio. */
const IMAGE_MAX = 3_000_000;
const DATA_IMAGE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

/** Saved form of a draft: the draft plus when it was made. */
type StoredDraft = DesignDraft & { savedAt: number };

export function saveDraft(draft: DesignDraft, now = Date.now()) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...draft, savedAt: now } satisfies StoredDraft));
    return true;
  } catch {
    return false;
  }
}

/** Validate a stored draft: shape, size, image format and age. Pure, so it can be tested. */
export function parseDraft(raw: string | null, now = Date.now()): DesignDraft | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<StoredDraft>;
    const { summary, image, savedAt } = value;
    if (typeof summary !== 'string' || typeof image !== 'string' || typeof savedAt !== 'number')
      return null;
    if (!summary.trim() || summary.length > SUMMARY_MAX) return null;
    if (image.length > IMAGE_MAX || !DATA_IMAGE.test(image)) return null;
    if (savedAt > now || now - savedAt > DRAFT_MAX_AGE_MS) return null;
    return { summary, image };
  } catch {
    return null;
  }
}

export function readDraft(): DesignDraft | null {
  try {
    return parseDraft(sessionStorage.getItem(KEY));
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
