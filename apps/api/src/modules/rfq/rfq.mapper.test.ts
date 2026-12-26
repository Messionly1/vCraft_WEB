import type { AccountStatus, ArtisanProfileStatus, Role } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import type { AuthUser } from '../../shared/auth/types';
import {
  toMyQuoteRequestItem,
  toQuoteRequestDetail,
  toQuoteRequestSummary,
  type ViewerClass,
} from './rfq.mapper';
import type { BoardRow, DetailRow, MyQuoteRequestRow } from './rfq.repository';
import { resolveViewerClass } from './rfq.service';

const NOW = new Date('2026-11-21T05:00:00.000Z');
const buyerId = '00000000-0000-4000-8000-000000000001';
const artisanId = '00000000-0000-4000-8000-000000000002';

function user(
  id: string,
  role: Role,
  profileStatus?: ArtisanProfileStatus,
  status: AccountStatus = 'ACTIVE',
): AuthUser {
  return { id, role, profileStatus, status, sessionId: 'session', mustChangePassword: false };
}

function detail(overrides: Partial<DetailRow> = {}): DetailRow {
  return {
    id: '00000000-0000-4000-8000-000000000010',
    buyerId,
    title: 'Đặt làm 500 sản phẩm thủ công',
    categoryId: '00000000-0000-4000-8000-000000000011',
    referenceProductId: '00000000-0000-4000-8000-000000000012',
    referenceProductName: 'Sản phẩm tham khảo',
    quantity: 500,
    description: 'Mô tả đầy đủ dành cho người xem đã đăng nhập.',
    budget: 50_000_000n,
    bidDeadline: new Date('2026-11-25T00:00:00.000Z'),
    bidClosesAt: new Date('2026-11-26T00:00:00.000Z'),
    deliveryDeadline: new Date('2026-12-10T00:00:00.000Z'),
    status: 'ACCEPTED',
    postedAt: new Date('2026-11-20T02:00:00.000Z'),
    acceptedAt: new Date('2026-11-21T02:00:00.000Z'),
    cancelledBy: 'ADMIN',
    cancelReason: 'Vi phạm quy định của sàn',
    cancelledAt: new Date('2026-11-21T03:00:00.000Z'),
    expiredAt: null,
    bidCount: 3,
    allotmentCount: 2,
    version: 4,
    createdAt: new Date('2026-11-19T02:00:00.000Z'),
    updatedAt: new Date('2026-11-21T04:00:00.000Z'),
    buyer: { displayName: 'Buyer A', email: 'buyer@example.com', phone: '0901234567' },
    category: { id: '00000000-0000-4000-8000-000000000011', name: 'Thủ công' },
    stages: [{ id: '00000000-0000-4000-8000-000000000013', name: 'Hoàn thiện', sortOrder: 1 }],
    bids: [
      {
        id: '00000000-0000-4000-8000-000000000020',
        status: 'ACCEPTED',
        currentVersion: 2,
        acceptedVersion: 2,
        versions: [
          {
            versionNo: 2,
            unitPrice: 100_000,
            quantity: 500,
            completionDate: new Date('2026-12-08T00:00:00.000Z'),
          },
        ],
        allotment: { id: '00000000-0000-4000-8000-000000000021' },
      },
    ],
    ...overrides,
  };
}

describe('resolveViewerClass V1–V8', () => {
  const accepted = detail();
  const open = detail({ status: 'BIDDING', acceptedAt: null });

  it.each([
    ['V1', user(buyerId, 'BUYER'), accepted, accepted.bids[0]],
    ['V2', user(artisanId, 'ARTISAN', 'APPROVED'), accepted, accepted.bids[0]],
    [
      'V3',
      user(artisanId, 'ARTISAN', 'APPROVED'),
      accepted,
      { ...accepted.bids[0], status: 'SUBMITTED' as const },
    ],
    ['V4', user(artisanId, 'ARTISAN', 'APPROVED'), accepted, undefined],
    ['V5', user('00000000-0000-4000-8000-000000000030', 'ADMIN'), open, undefined],
    ['V6', user('00000000-0000-4000-8000-000000000030', 'ADMIN'), accepted, undefined],
    ['V7', user('00000000-0000-4000-8000-000000000031', 'BUYER'), accepted, undefined],
    ['V8', undefined, accepted, undefined],
  ] as const)('resolves %s in SRS priority order', (expected, viewer, request, bid) => {
    expect(resolveViewerClass(viewer, request, bid as DetailRow['bids'][number] | undefined)).toBe(
      expected,
    );
  });

  it('treats an unapproved Artisan as V7', () => {
    expect(resolveViewerClass(user(artisanId, 'ARTISAN', 'PENDING'), accepted)).toBe('V7');
  });

  it('treats a locked approved Artisan as V7', () => {
    expect(resolveViewerClass(user(artisanId, 'ARTISAN', 'APPROVED', 'LOCKED'), accepted)).toBe(
      'V7',
    );
  });
});

describe('QuoteRequestDetail D1–D14 privacy matrix', () => {
  const options = {
    isMatch: true,
    referenceProductIsPublic: true,
    attachments: [
      {
        id: '00000000-0000-4000-8000-000000000040',
        kind: 'PDF' as const,
        originalName: 'yeu-cau.pdf',
        sizeBytes: 1000,
      },
    ],
  };
  const classes: ViewerClass[] = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8'];
  const d2 = new Set<ViewerClass>(['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7']);
  const d4d5 = new Set<ViewerClass>(['V1', 'V2', 'V3', 'V4', 'V5', 'V6']);
  const d6 = new Set<ViewerClass>(['V1', 'V2', 'V6']);
  const d7d8 = new Set<ViewerClass>(['V2', 'V3']);
  const d11 = new Set<ViewerClass>(['V1', 'V2', 'V3', 'V4', 'V6', 'V7']);
  const d14 = new Set<ViewerClass>(['V1', 'V3', 'V6']);

  it.each(classes)('maps %s and omits forbidden fields from JSON', (viewerClass) => {
    const mapped = toQuoteRequestDetail(detail(), viewerClass, options, NOW);
    const json = JSON.parse(JSON.stringify(mapped)) as Record<string, unknown>;

    for (const key of ['id', 'title', 'status', 'bidCount', 'isAcceptingBids', 'allowedActions']) {
      expect(json).toHaveProperty(key);
    }
    for (const key of ['description', 'deliveryDeadline', 'referenceProduct', 'stages']) {
      expect(Object.hasOwn(json, key)).toBe(d2.has(viewerClass));
    }
    for (const key of ['buyerName', 'attachments', 'budget']) {
      expect(Object.hasOwn(json, key)).toBe(d4d5.has(viewerClass));
    }
    expect(Object.hasOwn(json, 'buyerContact')).toBe(d6.has(viewerClass));
    expect(Object.hasOwn(json, 'myBid')).toBe(d7d8.has(viewerClass));
    expect(Object.hasOwn(json, 'allotmentCount')).toBe(d11.has(viewerClass));
    expect(Object.hasOwn(json, 'cancelReason')).toBe(d14.has(viewerClass));
    expect(Object.hasOwn(json, 'cancelledBy')).toBe(d14.has(viewerClass));
    expect(Object.hasOwn(json, 'isMatch')).toBe(['V2', 'V3', 'V4'].includes(viewerClass));
    expect(Object.hasOwn(json, 'version')).toBe(viewerClass === 'V1');

    // D7–D10, D12 and D13 are separate BID/Allotment operations, never embedded here.
    for (const forbidden of ['bids', 'bidVersions', 'messages', 'allotments', 'histories']) {
      expect(json).not.toHaveProperty(forbidden);
    }
  });

  it('omits a private/deleted product id while preserving its stored name', () => {
    const mapped = toQuoteRequestDetail(detail(), 'V4', { referenceProductIsPublic: false }, NOW);
    expect(mapped.referenceProduct).toEqual({ name: 'Sản phẩm tham khảo' });
  });
});

describe('QuoteRequestSummary public boundary', () => {
  it('contains only board-safe data and optional Artisan labels', () => {
    const source = detail();
    const row: BoardRow = {
      id: source.id,
      title: source.title,
      categoryId: source.categoryId,
      referenceProductId: source.referenceProductId,
      category: source.category,
      stages: source.stages.map(({ id }) => ({ id })),
      quantity: source.quantity,
      bidDeadline: source.bidDeadline,
      bidClosesAt: source.bidClosesAt,
      status: 'BIDDING',
      bidCount: source.bidCount,
      postedAt: source.postedAt,
    };
    const mapped = toQuoteRequestSummary(row, NOW, { isMatch: true, hasMyBid: true });
    expect(mapped).toMatchObject({ isMatch: true, hasMyBid: true, bidCount: 3 });
    expect(mapped.category).toEqual(row.category);
    for (const forbidden of ['buyerName', 'description', 'budget', 'attachments', 'bids']) {
      expect(mapped).not.toHaveProperty(forbidden);
    }
  });
});

describe('MyQuoteRequestItem owner boundary', () => {
  it('maps only owner-list fields and preserves cancellation details', () => {
    const row = {
      id: '00000000-0000-4000-8000-000000000099',
      title: 'Yêu cầu của Buyer',
      category: { id: '00000000-0000-4000-8000-000000000098', name: 'Quạt giấy' },
      quantity: 500,
      bidDeadline: new Date('2026-11-30T00:00:00.000Z'),
      status: 'CANCELLED',
      bidCount: 2,
      cancelledBy: 'ADMIN',
      cancelReason: 'Vi phạm quy định',
      updatedAt: new Date('2026-11-21T05:00:00.000Z'),
    } as unknown as MyQuoteRequestRow;

    const mapped = toMyQuoteRequestItem(row);
    expect(mapped.category).toEqual(row.category);
    expect(mapped).toEqual({
      id: row.id,
      title: row.title,
      category: row.category,
      quantity: 500,
      bidDeadline: '2026-11-30',
      status: 'CANCELLED',
      bidCount: 2,
      cancelledBy: 'ADMIN',
      cancelReason: 'Vi phạm quy định',
      updatedAt: '2026-11-21T05:00:00.000Z',
    });
    expect(JSON.stringify(mapped)).not.toContain('buyer');
    expect(JSON.stringify(mapped)).not.toContain('bids');
  });
});
