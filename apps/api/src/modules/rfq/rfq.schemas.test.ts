import { describe, expect, it } from 'vitest';
import {
  createQuoteRequestBody,
  cancelQuoteRequestBody,
  listQuoteRequestsQuery,
  listMyQuoteRequestsQuery,
  adminMessagesQuery,
  updateQuoteRequestBody,
} from './rfq.schemas';

describe('RFQ-03 request schemas', () => {
  it('accepts a title-only draft and preserves explicit nulls', () => {
    expect(createQuoteRequestBody.parse({ title: '  Bản nháp  ' })).toEqual({
      title: 'Bản nháp',
    });
    expect(
      updateQuoteRequestBody.parse({
        version: 2,
        categoryId: null,
        description: null,
        bidDeadline: null,
      }),
    ).toEqual({ version: 2, categoryId: null, description: null, bidDeadline: null });
  });

  it.each([
    [{ title: '' }, 'title'],
    [{ title: 'x'.repeat(151) }, 'title'],
    [{ title: 'ok', quantity: 0 }, 'quantity'],
    [{ title: 'ok', budget: 1_000_000_000_000 }, 'budget'],
    [{ title: 'ok', stageIds: Array(10).fill('00000000-0000-4000-8000-000000000001') }, 'stageIds'],
    [{ title: 'ok', bidDeadline: '2026-02-30' }, 'bidDeadline'],
  ])('rejects invalid draft field %#', (input, field) => {
    const result = createQuoteRequestBody.safeParse(input);
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues.some(({ path }) => path[0] === field)).toBe(true);
  });

  it('requires version for PATCH and rejects unknown fields', () => {
    expect(updateQuoteRequestBody.safeParse({ title: 'Mới' }).success).toBe(false);
    expect(updateQuoteRequestBody.safeParse({ version: 1, unknown: true }).success).toBe(false);
  });
});

describe('RFQ-04 list query schema', () => {
  it('defaults to OPEN page 1 and coerces an explicit page', () => {
    expect(listQuoteRequestsQuery.parse({})).toEqual({ state: 'OPEN', page: 1 });
    expect(listQuoteRequestsQuery.parse({ state: 'ALL', page: '2' })).toEqual({
      state: 'ALL',
      page: 2,
    });
  });

  it.each([{ state: 'DRAFT' }, { page: 0 }, { categoryId: 'not-a-uuid' }, { extra: true }])(
    'rejects invalid query %#',
    (query) => expect(listQuoteRequestsQuery.safeParse(query).success).toBe(false),
  );
});

describe('RFQ-05 cancellation and owner list schemas', () => {
  it('accepts no reason and trims a valid reason', () => {
    expect(cancelQuoteRequestBody.parse({})).toEqual({});
    expect(cancelQuoteRequestBody.parse({ reason: '   ' })).toEqual({ reason: undefined });
    expect(cancelQuoteRequestBody.parse({ reason: '  Không còn nhu cầu  ' })).toEqual({
      reason: 'Không còn nhu cầu',
    });
  });

  it('rejects reasons over 500 characters and unknown fields', () => {
    expect(cancelQuoteRequestBody.safeParse({ reason: 'x'.repeat(501) }).success).toBe(false);
    expect(cancelQuoteRequestBody.safeParse({ unknown: true }).success).toBe(false);
  });

  it('supports owner status filtering and pagination', () => {
    expect(listMyQuoteRequestsQuery.parse({})).toEqual({ page: 1 });
    expect(listMyQuoteRequestsQuery.parse({ status: 'CANCELLED', page: '2' })).toEqual({
      status: 'CANCELLED',
      page: 2,
    });
    expect(
      listMyQuoteRequestsQuery.parse({ status: 'INVALID', page: '0', ignored: 'value' }),
    ).toEqual({
      page: 1,
    });
  });
});

describe('TASK-RFQ-10 admin message cursor schema', () => {
  it('accepts the message ID cursor defined by the contract and leniently defaults invalid cursors', () => {
    const messageId = '00000000-0000-4000-8000-000000000001';
    expect(adminMessagesQuery.parse({ before: messageId })).toEqual({ before: messageId });
    expect(adminMessagesQuery.parse({ before: '2026-11-24T10:00:00.000Z' })).toEqual({});
  });
});
