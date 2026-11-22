import { describe, expect, it } from 'vitest';
import {
  boardState,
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
});
