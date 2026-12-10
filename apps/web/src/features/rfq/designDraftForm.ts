// Quy tắc thuần cho phần "mẫu quạt tự thiết kế" và "ước lượng cỡ" trong form yêu cầu báo giá (FR-RFQ-01).
// Tách khỏi component để test được: giới hạn 5 tệp (openapi `attachmentIds` maxItems 5), khóa lưu khi
// còn tệp đang tải, mô tả tối đa 5.000 ký tự.
import type { DesignDraft } from '../../shared/lib/designDraft';
import { withSizeSentence } from '../prod/size/size';

export const MAX_ATTACHMENTS = 5;
export const DESCRIPTION_MAX = 5000;

/** The home-page fan draft is only offered when creating a new request from `?mau=thiet-ke`. */
export function draftForNewRequest(
  isNew: boolean,
  mau: string | null,
  read: () => DesignDraft | null,
): DesignDraft | null {
  return isNew && mau === 'thiet-ke' ? read() : null;
}

export interface AttachmentCounts {
  /** Saved non-image attachments (PDF) kept as they are. */
  fixed: number;
  /** Finished images in the form, including an attached draft. */
  images: number;
  /** Files still uploading in ImageUploader. */
  uploading: number;
  /** The draft image is uploading. */
  draftUploading: boolean;
}

/** Free slots out of 5, counting files that are still uploading so two uploads cannot exceed 5. */
export function attachmentSlotsLeft({
  fixed,
  images,
  uploading,
  draftUploading,
}: AttachmentCounts) {
  return Math.max(0, MAX_ATTACHMENTS - fixed - images - uploading - (draftUploading ? 1 : 0));
}

/** `max` for ImageUploader: it counts its own files, so reserve the slot of a draft being uploaded. */
export function uploaderMax(fixed: number, draftUploading: boolean) {
  return Math.max(0, MAX_ATTACHMENTS - fixed - (draftUploading ? 1 : 0));
}

/** Saving is blocked while anything is still uploading, so no attachment is left out of the request. */
export function canSaveRequest(state: {
  saving: boolean;
  uploaderUploading: boolean;
  draftUploading: boolean;
}) {
  return !state.saving && !state.uploaderUploading && !state.draftUploading;
}

/** Ids sent as `attachmentIds`; `null` when they would exceed the contract's 5. */
export function attachmentIdsFor(fixedIds: string[], imageIds: string[]): string[] | null {
  const ids = [...fixedIds, ...imageIds];
  return ids.length > MAX_ATTACHMENTS ? null : ids;
}

/**
 * Description with the size sentence written in, or `null` when it would pass 5.000 characters.
 * Never cut the text: a half sentence would be worse than none.
 */
export function describeWithSize(description: string, cm: number): string | null {
  const next = withSizeSentence(description, cm);
  return next.length > DESCRIPTION_MAX ? null : next;
}
