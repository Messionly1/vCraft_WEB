import { Prisma } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  isShowroomOpen,
  missingForPublish,
  toMyShowroom,
  toShowroomCard,
  toShowroomPublic,
} from './show.mapper';
import { compareShowroomNames, type ShowroomDetails } from './show.repository';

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
    const out = toMyShowroom({ ...row, story: null, latitude: new Prisma.Decimal(0) }, [], {
      featuredProductIds: [],
      collectionProductIds: [],
    });
    expect(out).toMatchObject({
      latitude: 0,
      gallery: [],
      featuredProductIds: [],
      collectionProductIds: [],
    });
    for (const key of ['story', 'longitude', 'slug', 'coverImage', 'contactEmail', 'publishedAt']) {
      expect(key in out).toBe(false);
    }
    expect(out).not.toHaveProperty('ownerId');
  });

  it('omits an absent card cover and keeps optional public fields absent', () => {
    expect(toShowroomCard({ ...row, slug: 'xuong-quat' })).not.toHaveProperty('coverImage');
    const published: ShowroomDetails = {
      ...row,
      slug: 'xuong-quat',
      status: 'PUBLISHED',
      latitude: new Prisma.Decimal(0),
      longitude: new Prisma.Decimal(105.5),
      coverImage: {
        id: 'cover',
        uploaderId: row.ownerId,
        context: 'SHOWROOM',
        visibility: 'PUBLIC',
        kind: 'IMAGE',
        originalName: 'cover.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 100,
        width: null,
        height: null,
        storageKey: '2026/11/cover',
        createdAt: row.createdAt,
        attachedAt: row.createdAt,
      },
      artisans: [
        {
          id: 'member',
          showroomId: row.id,
          name: 'Nghệ nhân',
          bio: null,
          portraitImageId: null,
          portraitImage: null,
          sortOrder: 0,
        },
      ],
    };
    const out = toShowroomPublic(
      published,
      [],
      { featuredProducts: [], products: [], productTotal: 0 },
      [],
    );
    expect(out).toMatchObject({
      slug: 'xuong-quat',
      latitude: 0,
      longitude: 105.5,
      artisans: [{ id: 'member', name: 'Nghệ nhân' }],
      certificates: [],
      gallery: [],
      openingHours: [],
      recentBatches: [],
      isOpenNow: false,
      products: [],
      featuredProducts: [],
    });
    expect(out.artisans[0]).toEqual({ id: 'member', name: 'Nghệ nhân' });
    for (const key of ['familyHistory', 'contactEmail', 'otherLinks', 'ownerId', 'version']) {
      expect(out).not.toHaveProperty(key);
    }
  });

  it('uses Vietnamese local hours with an exclusive closing time', () => {
    const hours = [{ weekday: 1, isClosed: false, openTime: '08:00', closeTime: '17:00' }];
    expect(isShowroomOpen(hours, new Date('2026-11-23T01:00:00Z'))).toBe(true);
    expect(isShowroomOpen(hours, new Date('2026-11-23T10:00:00Z'))).toBe(false);
    expect(isShowroomOpen(hours, new Date('2026-11-24T01:00:00Z'))).toBe(false);
  });

  it('orders Vietnamese letters first and id breaks equal-name ties', () => {
    const workshops = [
      { id: 'b', name: 'An' },
      { id: 'd', name: 'Đông' },
      { id: 'c', name: 'Dân' },
      { id: 'a', name: 'An' },
      { id: 'e', name: 'Ân' },
      { id: 'f', name: 'Bình' },
    ];
    expect(workshops.sort(compareShowroomNames).map(({ id }) => id)).toEqual([
      'a',
      'b',
      'e',
      'f',
      'c',
      'd',
    ]);
  });
});
