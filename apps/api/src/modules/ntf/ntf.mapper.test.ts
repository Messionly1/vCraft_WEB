import type { Notification } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { toNotification } from './ntf.mapper';

const row: Notification = {
  id: 'e444bec5-64aa-4e74-ae56-77d6419e990a',
  recipientId: '2167bd7d-c004-47ed-ba88-f0f0a0662c5f',
  type: 'NTF_06',
  summary: 'Bid selected',
  createdAt: new Date('2026-02-03T10:00:00Z'),
  readAt: null,
  targetType: null,
  targetId: 'abc2e6c6-d955-461a-ab1b-19366b7700c9',
  quoteRequestId: '5a1862e0-5d8f-44db-a423-7fa0347ee16b',
};

describe('toNotification', () => {
  it('returns only public fields when the target type is missing', () => {
    expect(toNotification(row)).toStrictEqual({
      id: row.id,
      type: row.type,
      summary: row.summary,
      createdAt: '2026-02-03T10:00:00.000Z',
      readAt: null,
    });
  });

  it('omits a target without an id', () => {
    expect(toNotification({ ...row, targetType: 'ALLOTMENT', targetId: null })).not.toHaveProperty(
      'target',
    );
  });

  it('nests the request id inside the target and serializes the read time', () => {
    const readAt = new Date('2026-02-04T11:00:00Z');
    expect(toNotification({ ...row, targetType: 'ALLOTMENT', readAt })).toStrictEqual({
      id: row.id,
      type: row.type,
      summary: row.summary,
      createdAt: row.createdAt.toISOString(),
      readAt: '2026-02-04T11:00:00.000Z',
      target: { type: 'ALLOTMENT', id: row.targetId, quoteRequestId: row.quoteRequestId },
    });
  });

  it('keeps a complete target without a quote request id', () => {
    const result = toNotification({ ...row, targetType: 'SHOWROOM', quoteRequestId: null });
    expect(result.target).toStrictEqual({ type: 'SHOWROOM', id: row.targetId });
  });
});
