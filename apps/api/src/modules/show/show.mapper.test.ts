import { Prisma } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { missingForPublish, toMyShowroom } from './show.mapper';
import type { ShowroomDetails } from './show.repository';

const row: ShowroomDetails = {
  id: 'showroom',
  ownerId: 'artisan',
  status: 'DRAFT',
  slug: null,
  name: 'Xưởng quạt',
  coverImageId: null,
  story: 'Đây là câu chuyện về xưởng quạt truyền thống Chàng Sơn.',
  familyHistory: null,
  address: 'Làng quạt Chàng Sơn',
  contactPhone: '0900000000',
  contactEmail: null,
  otherLinks: null,
  latitude: null,
  longitude: null,
  acceptsVisitors: false,
  publishedAt: null,
  version: 1,
  createdAt: new Date('2026-11-20T00:00:00Z'),
  updatedAt: new Date('2026-11-20T00:00:00Z'),
  coverImage: null,
  categories: [],
  stages: [],
  artisans: [],
  certificates: [],
  openingHours: [],
  products: [],
};

describe('showroom DTO', () => {
  it('lists missing fields in publication order', () => {
    expect(missingForPublish(row)).toEqual(['coverImage', 'location']);
    expect(missingForPublish({ ...row, story: 'a'.repeat(49) })).toEqual([
      'coverImage',
      'story',
      'location',
    ]);
  });

  it('omits nullable fields and serializes numeric coordinates', () => {
    const out = toMyShowroom({ ...row, story: null, latitude: new Prisma.Decimal(0) }, [], []);
    expect(out).toMatchObject({ latitude: 0, gallery: [], featuredProductIds: [] });
    for (const key of ['story', 'longitude', 'slug', 'coverImage', 'contactEmail', 'publishedAt']) {
      expect(key in out).toBe(false);
    }
    expect(out).not.toHaveProperty('ownerId');
  });
});
