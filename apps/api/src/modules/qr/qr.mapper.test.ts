import { Prisma } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { env } from '../../config/env';
import { toBatchTrace, toRecentBatch } from './qr.mapper';
import type { BatchTraceRow } from './qr.repository';

const row: BatchTraceRow = {
  code: 'CS-ABCDE-23456',
  quantity: 30,
  startDate: new Date('2026-11-20'),
  status: 'IN_PRODUCTION',
  completedDate: null,
  note: null,
  product: { id: 'product-id', name: 'Paper fan', status: 'PUBLIC' },
  showroom: {
    id: 'showroom-id',
    slug: 'fan-workshop',
    name: 'Fan workshop',
    status: 'PUBLISHED',
    latitude: new Prisma.Decimal(21.02),
    longitude: new Prisma.Decimal(105.58),
    story: null,
    coverImage: null,
    certificates: [{ name: 'Craft certificate', issuer: null, issuedYear: null }],
    owner: { status: 'ACTIVE', artisanProfile: { status: 'APPROVED' } },
  },
  milestones: [],
};

describe('toRecentBatch', () => {
  it.each(['IN_PRODUCTION', 'COMPLETED'] as const)(
    'maps a %s batch to its public summary',
    (status) => {
      expect(toRecentBatch({ ...row, status })).toStrictEqual({
        code: row.code,
        productName: row.product.name,
        status,
        publicUrl: `${env.PUBLIC_BASE_URL.replace(/\/+$/, '')}/lo/${row.code}`,
      });
    },
  );
});

describe('toBatchTrace', () => {
  it('omits the hidden product ID while keeping the showroom link and coordinates', () => {
    const trace = toBatchTrace(
      { ...row, product: { ...row.product, status: 'HIDDEN' } },
      undefined,
      new Map(),
    );

    expect(trace.product).toEqual({ name: row.product.name });
    expect(trace.showroom).toMatchObject({
      id: row.showroom.id,
      slug: row.showroom.slug,
      latitude: 21.02,
      longitude: 105.58,
    });
  });

  it('marks a locked owner as suspended and omits both links and the location', () => {
    const owner = { ...row.showroom.owner, status: 'LOCKED' as const };
    const trace = toBatchTrace(
      { ...row, showroom: { ...row.showroom, owner } },
      undefined,
      new Map(),
    );

    expect(trace.showroom).toEqual({
      name: row.showroom.name,
      isSuspended: true,
      certificates: [{ name: 'Craft certificate' }],
    });
    expect(trace.product).toEqual({ name: row.product.name });
  });

  it('limits the story to 300 characters', () => {
    const prefix = `${'a'.repeat(299)}🪭`;
    const showroom = { ...row.showroom, story: `${prefix}remaining story` };
    const trace = toBatchTrace({ ...row, showroom }, undefined, new Map());

    expect(trace.showroom.storyExcerpt).toBe(prefix);
  });

  it('omits optional values when they are absent and includes the date only for a completed batch', () => {
    const trace = toBatchTrace(row, undefined, new Map());

    expect(trace.showroom).not.toHaveProperty('coverImage');
    expect(trace.showroom).not.toHaveProperty('storyExcerpt');
    expect(trace.showroom.certificates).toEqual([{ name: 'Craft certificate' }]);
    expect(trace.product).not.toHaveProperty('thumbnail');
    expect(trace.batch).toEqual({
      code: row.code,
      quantity: row.quantity,
      startDate: '2026-11-20',
      status: 'IN_PRODUCTION',
    });

    const completedDate = new Date('2026-11-21');
    const completed = toBatchTrace(
      { ...row, status: 'COMPLETED', completedDate },
      undefined,
      new Map(),
    );
    expect(completed.batch.completedDate).toBe('2026-11-21');
  });
});
