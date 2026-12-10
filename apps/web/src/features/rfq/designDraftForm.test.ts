import { describe, expect, it, vi } from 'vitest';
import { sizeSentence } from '../prod/size/size';
import {
  DESCRIPTION_MAX,
  attachmentIdsFor,
  attachmentSlotsLeft,
  canSaveRequest,
  describeWithSize,
  draftForNewRequest,
  uploaderMax,
} from './designDraftForm';

const draft = { summary: 'Mẫu quạt thiết kế trên vCraft', image: 'data:image/jpeg;base64,AAAA' };

describe('design draft in the RFQ editor (FR-RFQ-01)', () => {
  it('offers the draft only when creating a new request from ?mau=thiet-ke', () => {
    const read = vi.fn(() => draft);
    expect(draftForNewRequest(true, 'thiet-ke', read)).toBe(draft);
    // Editing an existing request never reads the draft, so its saved images and PDF stay as they are.
    expect(draftForNewRequest(false, 'thiet-ke', read)).toBeNull();
    expect(draftForNewRequest(true, null, read)).toBeNull();
    expect(draftForNewRequest(true, 'khac', read)).toBeNull();
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('keeps saved PDFs and images in attachmentIds', () => {
    expect(attachmentIdsFor(['pdf-1'], ['img-1', 'img-2'])).toEqual(['pdf-1', 'img-1', 'img-2']);
  });

  it('never sends more than the contract allows (attachmentIds maxItems 5)', () => {
    expect(attachmentIdsFor(['pdf-1'], ['a', 'b', 'c', 'd'])).toHaveLength(5);
    expect(attachmentIdsFor(['pdf-1'], ['a', 'b', 'c', 'd', 'e'])).toBeNull();
  });

  it('blocks Save / Publish while the draft or any file is still uploading', () => {
    const idle = { saving: false, uploaderUploading: false, draftUploading: false };
    expect(canSaveRequest(idle)).toBe(true);
    expect(canSaveRequest({ ...idle, draftUploading: true })).toBe(false);
    expect(canSaveRequest({ ...idle, uploaderUploading: true })).toBe(false);
    expect(canSaveRequest({ ...idle, saving: true })).toBe(false);
  });

  it('counts files still uploading, so the draft and 5 picked files cannot make 6', () => {
    // Five files picked and still uploading: no slot left for the draft.
    expect(attachmentSlotsLeft({ fixed: 0, images: 0, uploading: 5, draftUploading: false })).toBe(
      0,
    );
    // Four uploading + one PDF kept from the saved request: full as well.
    expect(attachmentSlotsLeft({ fixed: 1, images: 0, uploading: 4, draftUploading: false })).toBe(
      0,
    );
    expect(attachmentSlotsLeft({ fixed: 1, images: 2, uploading: 1, draftUploading: false })).toBe(
      1,
    );
  });

  it('reserves the draft slot in ImageUploader while the draft uploads', () => {
    expect(uploaderMax(0, false)).toBe(5);
    expect(uploaderMax(0, true)).toBe(4);
    expect(uploaderMax(1, true)).toBe(3);
    expect(uploaderMax(5, true)).toBe(0);
    // After a failed draft upload the slot is free again for a retry.
    expect(uploaderMax(0, false)).toBe(5);
  });
});

describe('size sentence near the 5.000-character limit', () => {
  it('adds the whole sentence when it fits', () => {
    expect(describeWithSize('Quạt giấy in logo.', 25)).toBe(
      `Quạt giấy in logo.\n${sizeSentence(25)}`,
    );
  });

  it('replaces an earlier size sentence instead of stacking it', () => {
    const before = `Quạt giấy.\n${sizeSentence(20)}`;
    expect(describeWithSize(before, 30)).toBe(`Quạt giấy.\n${sizeSentence(30)}`);
  });

  it('refuses rather than cutting the sentence when the description is nearly full', () => {
    const line = sizeSentence(25);
    const exact = 'x'.repeat(DESCRIPTION_MAX - line.length - 1);
    expect(describeWithSize(exact, 25)).toHaveLength(DESCRIPTION_MAX);
    expect(describeWithSize(`${exact}y`, 25)).toBeNull();
    expect(describeWithSize('x'.repeat(DESCRIPTION_MAX), 25)).toBeNull();
  });
});
