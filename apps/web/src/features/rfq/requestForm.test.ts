import { describe, expect, it, vi } from 'vitest';
import type { Schemas } from '../../shared/api/client';
import {
  boardState,
  includeSelected,
  previousPageAfterRemoval,
  saveQuoteRequest,
  toCreateInput,
  toUpdateInput,
  validateRequestForm,
  type RequestFormState,
} from './requestForm';

const form = (overrides: Partial<RequestFormState> = {}): RequestFormState => ({
  title: 'Đặt làm 500 chiếc quạt giấy',
  categoryId: '11111111-1111-4111-8111-111111111111',
  referenceProductId: '',
  stageIds: [],
  quantity: '500',
  description: 'Yêu cầu quạt giấy in logo hai màu và đóng gói theo từng bó.',
  budget: '60000000',
  bidDeadline: '2026-11-27',
  deliveryDeadline: '2026-12-02',
  ...overrides,
});

describe('RFQ request form helpers', () => {
  it('allows a sparse draft but enforces publish rules', () => {
    expect(
      validateRequestForm(
        form({
          title: 'Nháp',
          categoryId: '',
          quantity: '',
          description: '',
          bidDeadline: '',
          deliveryDeadline: '',
        }),
        'draft',
        '2026-11-22',
      ),
    ).toEqual({});
    expect(
      validateRequestForm(
        form({
          title: 'Nháp',
          categoryId: '',
          quantity: '',
          description: '',
          bidDeadline: '',
          deliveryDeadline: '',
        }),
        'publish',
        '2026-11-22',
      ),
    ).toMatchObject({
      title: expect.any(String),
      categoryId: expect.any(String),
      quantity: expect.any(String),
      description: expect.any(String),
      bidDeadline: expect.any(String),
      deliveryDeadline: expect.any(String),
    });
  });

  it('uses null to clear editable fields on update', () => {
    expect(
      toUpdateInput(
        form({
          categoryId: '',
          referenceProductId: '',
          quantity: '',
          description: '',
          budget: '',
          bidDeadline: '',
          deliveryDeadline: '',
        }),
        [],
        3,
      ),
    ).toMatchObject({
      categoryId: null,
      referenceProductId: null,
      quantity: null,
      description: null,
      budget: null,
      bidDeadline: null,
      deliveryDeadline: null,
      version: 3,
    });
  });

  it('builds the exact API draft input and normalizes filters', () => {
    expect(toCreateInput(form(), ['image-id'])).toMatchObject({
      title: 'Đặt làm 500 chiếc quạt giấy',
      quantity: 500,
      budget: 60_000_000,
      attachmentIds: ['image-id'],
    });
    expect(boardState('CLOSED')).toBe('CLOSED');
    expect(boardState('bad')).toBe('OPEN');
  });

  it('keeps the created draft for a retry when publishing fails', async () => {
    const draft: Schemas['QuoteRequestDetail'] = {
      id: 'request-id',
      title: form().title,
      status: 'DRAFT',
      viewerClass: 'V1',
      bidCount: 0,
      isAcceptingBids: false,
      version: 1,
      allowedActions: ['EDIT', 'PUBLISH'],
    };
    const create = vi.fn().mockResolvedValue(draft);
    const update = vi.fn().mockResolvedValue({ ...draft, version: 2 });
    const publish = vi
      .fn()
      .mockRejectedValueOnce(new Error('publish failed'))
      .mockResolvedValueOnce({ ...draft, status: 'SENT' });
    let current: Schemas['QuoteRequestDetail'] | null = null;
    const remember = (saved: Schemas['QuoteRequestDetail']) => {
      current = saved;
    };

    await expect(
      saveQuoteRequest(current, form(), [], 'publish', { create, update, publish }, remember),
    ).rejects.toThrow('publish failed');
    await saveQuoteRequest(current, form(), [], 'publish', { create, update, publish }, remember);

    expect(create).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith('request-id', expect.objectContaining({ version: 1 }));
    expect(publish).toHaveBeenCalledTimes(2);
  });

  it('saves an edited draft with its existing attachments without publishing it', async () => {
    const draft: Schemas['QuoteRequestDetail'] = {
      id: 'request-id',
      title: form().title,
      status: 'DRAFT',
      viewerClass: 'V1',
      bidCount: 0,
      isAcceptingBids: false,
      version: 4,
      allowedActions: ['EDIT', 'PUBLISH'],
    };
    const update = vi.fn().mockResolvedValue({ ...draft, version: 5 });
    const publish = vi.fn();

    await saveQuoteRequest(
      draft,
      form(),
      ['saved-media-id'],
      'draft',
      { create: vi.fn(), update, publish },
      vi.fn(),
    );

    expect(update).toHaveBeenCalledWith(
      'request-id',
      expect.objectContaining({ attachmentIds: ['saved-media-id'], version: 4 }),
    );
    expect(publish).not.toHaveBeenCalled();
  });

  it('updates and publishes an edited draft while preserving its existing attachments', async () => {
    const draft: Schemas['QuoteRequestDetail'] = {
      id: 'request-id',
      title: form().title,
      status: 'DRAFT',
      viewerClass: 'V1',
      bidCount: 0,
      isAcceptingBids: false,
      version: 4,
      allowedActions: ['EDIT', 'PUBLISH'],
    };
    const update = vi.fn().mockResolvedValue({ ...draft, version: 5 });
    const publish = vi.fn().mockResolvedValue({ ...draft, status: 'SENT', version: 6 });

    await saveQuoteRequest(
      draft,
      form(),
      ['saved-media-id'],
      'publish',
      { create: vi.fn(), update, publish },
      vi.fn(),
    );

    expect(update).toHaveBeenCalledWith(
      'request-id',
      expect.objectContaining({ attachmentIds: ['saved-media-id'], version: 4 }),
    );
    expect(publish).toHaveBeenCalledWith('request-id');
  });

  it('keeps the selected reference product and backs up from an emptied page', () => {
    const selected = { id: 'selected', name: 'Sản phẩm đã chọn' };
    expect(includeSelected([{ id: 'other', name: 'Khác' }], selected)).toEqual([
      selected,
      { id: 'other', name: 'Khác' },
    ]);
    expect(previousPageAfterRemoval(3, 0)).toBe(2);
    expect(previousPageAfterRemoval(1, 0)).toBeUndefined();
    expect(previousPageAfterRemoval(3, 1)).toBeUndefined();
  });
});
