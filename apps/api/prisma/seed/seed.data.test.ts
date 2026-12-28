import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeProductName } from '../../src/modules/prod/prod.normalize';
import { distanceKm } from '../../src/modules/show/show.geo';
import { slugify } from '../../src/modules/show/show.slug';
import { newsImages } from './news.data';
import { CATEGORIES, STAGES } from './prod.seed';
import {
  buildCatalog,
  buildFixtures,
  buildShowrooms,
  buildWorkshops,
  DEMO_OWNER_ID,
  DEMO_SEED,
  demoReferenceDate,
  fixtureId,
  seedProfile,
} from './seed.data';
import {
  ASSET_DIR,
  K2_WORKSHOP,
  K7_WORKSHOP,
  loadWorkshops,
  RETIRED_WORKSHOPS,
  workshopImages,
} from './seed.workshops';

const asOf = new Date('2026-11-21T00:00:00Z');
const village = { lat: 21.0346, lng: 105.6054, radiusKm: 5 };
const showrooms = buildShowrooms(DEMO_SEED, asOf, village);
const { products, batches } = buildCatalog(DEMO_SEED, asOf, showrooms);

describe('buildShowrooms', () => {
  it('provides 50 active published households, one locked household and one active draft', () => {
    expect(showrooms).toHaveLength(52);
    expect(
      showrooms.filter(
        ({ user, showroom }) => user.status === 'ACTIVE' && showroom.status === 'PUBLISHED',
      ),
    ).toHaveLength(50);
    expect(
      showrooms.filter(
        ({ user, showroom }) => user.status === 'LOCKED' && showroom.status === 'PUBLISHED',
      ),
    ).toHaveLength(1);
    expect(
      showrooms.filter(
        ({ user, showroom }) => user.status === 'ACTIVE' && showroom.status === 'DRAFT',
      ),
    ).toHaveLength(1);
    expect(new Set(showrooms.map(({ user }) => user.email)).size).toBe(52);
    expect(new Set(showrooms.map(({ profile }) => profile.nationalId)).size).toBe(52);
    expect(new Set(showrooms.map(({ showroom }) => showroom.name)).size).toBe(52);
    expect(new Set(showrooms.map(({ showroom }) => showroom.slug)).size).toBe(52);
    expect(demoReferenceDate(showrooms[0]!.user.createdAt)).toEqual(asOf);
    for (const { showroom, gallery, categories, stages, artisans, certificates } of showrooms) {
      expect(showroom.slug).toBe(showroom.publishedAt ? slugify(showroom.name) : null);
      expect(showroom.story.length).toBeGreaterThanOrEqual(50);
      expect(showroom.story.length).toBeLessThanOrEqual(5000);
      expect(gallery.length).toBeGreaterThanOrEqual(3);
      expect(gallery.length).toBeLessThanOrEqual(12);
      expect(new Set(gallery).size).toBe(gallery.length);
      expect(gallery).toContain(showroom.coverImageId);
      expect(categories.length).toBeGreaterThanOrEqual(1);
      expect(categories.length).toBeLessThanOrEqual(3);
      expect(stages.length).toBeGreaterThanOrEqual(1);
      expect(stages.length).toBeLessThanOrEqual(4);
      expect(artisans.length).toBeLessThanOrEqual(3);
      expect(certificates.length).toBeLessThanOrEqual(3);
    }
  });

  it('spreads all coordinates within the village radius', () => {
    const points = showrooms.map(({ showroom }) => ({
      lat: showroom.latitude,
      lng: showroom.longitude,
    }));
    expect(new Set(points.map(({ lat, lng }) => `${lat},${lng}`)).size).toBe(52);
    const distances = points.map((point) => distanceKm(village, point));
    expect(Math.max(...distances)).toBeLessThanOrEqual(5);
    expect(Math.max(...distances)).toBeGreaterThan(4);
  });

  it('uses valid weekday hours across several schedules', () => {
    const schedules = showrooms.map(({ hours }) => hours);
    expect(schedules.some((hours) => hours.length === 0)).toBe(true);
    expect(
      schedules.some((hours) => hours.some(({ weekday, isClosed }) => weekday === 7 && isClosed)),
    ).toBe(true);
    expect(
      schedules.some(
        (hours) =>
          new Set(hours.filter(({ isClosed }) => !isClosed).map(({ openTime }) => openTime)).size >
          1,
      ),
    ).toBe(true);
    expect(
      schedules.some(
        (hours) =>
          hours.length === 7 &&
          hours.every(({ openTime, closeTime }) => openTime === '00:00' && closeTime === '23:59'),
      ),
    ).toBe(true);
    for (const hours of schedules) {
      expect(new Set(hours.map(({ weekday }) => weekday)).size).toBe(hours.length);
      for (const { weekday, isClosed, openTime, closeTime } of hours) {
        expect(weekday).toBeGreaterThanOrEqual(1);
        expect(weekday).toBeLessThanOrEqual(7);
        if (isClosed) {
          expect(openTime).toBeNull();
          expect(closeTime).toBeNull();
        } else {
          const time = /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/;
          expect(openTime).toMatch(time);
          expect(closeTime).toMatch(time);
          expect(closeTime! > openTime!).toBe(true);
        }
      }
    }
  });
});

describe('buildCatalog', () => {
  it('creates the requested product mix, covers every category and orders collections', () => {
    expect(products).toHaveLength(500);
    const publicProducts = products.filter(({ status }) => status === 'PUBLIC');
    expect(publicProducts).toHaveLength(450);
    expect(products.filter(({ status }) => status === 'HIDDEN')).toHaveLength(30);
    expect(products.filter(({ status }) => status === 'DRAFT')).toHaveLength(20);
    expect(new Set(publicProducts.map(({ category }) => category))).toEqual(new Set(CATEGORIES));
    expect(new Set(products.map(({ id }) => id)).size).toBe(500);
    expect(
      new Set(publicProducts.map(({ publishedAt }) => publishedAt?.getUTCMonth())).size,
    ).toBeGreaterThan(2);
    for (const product of products) {
      expect(product.nameNormalized).toBe(normalizeProductName(product.name));
      expect(product.imageIds.length).toBeGreaterThanOrEqual(1);
      expect(product.imageIds.length).toBeLessThanOrEqual(5);
      expect(new Set(product.imageIds).size).toBe(product.imageIds.length);
      if (product.status === 'PUBLIC') {
        expect(product.referencePrice).toBeGreaterThan(0);
        expect(product.publishedAt!.getTime()).toBeLessThan(asOf.getTime());
      }
    }
    const collections = showrooms.map(({ showroom }) =>
      products.filter(({ showroomId }) => showroomId === showroom.id),
    );
    expect(
      collections.filter(
        (collection) => collection.filter(({ status }) => status === 'PUBLIC').length > 24,
      ).length,
    ).toBeGreaterThan(1);
    expect(collections.some(([first]) => first && first.collectionOrder > 1)).toBe(true);
    for (const collection of collections) {
      expect(
        collection.filter(({ featuredOrder }) => featuredOrder !== null).length,
      ).toBeLessThanOrEqual(6);
      expect(
        collection.map(({ collectionOrder }) => collectionOrder).sort((a, b) => a - b),
      ).toEqual(collection.map((_, index) => index + 1));
    }
  });

  it('creates 60 batches with all trace scenarios and ordered milestone dates', () => {
    expect(batches).toHaveLength(60);
    expect(
      batches.filter(
        ({ milestones }) =>
          milestones.length === 9 && milestones.every(({ imageIds }) => imageIds.length === 2),
      ),
    ).toHaveLength(1);
    expect(batches.filter(({ milestones }) => milestones.length === 0)).toHaveLength(1);
    expect(batches.filter(({ status }) => status === 'COMPLETED')).toHaveLength(2);
    const hiddenIds = new Set(
      products.filter(({ status }) => status === 'HIDDEN').map(({ id }) => id),
    );
    expect(batches.filter(({ productId }) => hiddenIds.has(productId))).toHaveLength(1);
    const locked = showrooms.find(({ user }) => user.status === 'LOCKED')!;
    expect(batches.filter(({ showroomId }) => showroomId === locked.showroom.id)).toHaveLength(1);
    for (const batch of batches) {
      expect(products.find(({ id }) => id === batch.productId)?.showroomId).toBe(batch.showroomId);
      let previousDate = batch.startDate.getTime() - 1;
      for (const { performedDate, stageName, imageIds } of batch.milestones) {
        expect(STAGES).toContain(stageName);
        expect(performedDate.getTime()).toBeGreaterThan(previousDate);
        expect(performedDate.getTime()).toBeLessThanOrEqual(asOf.getTime());
        expect(new Set(imageIds).size).toBe(imageIds.length);
        previousDate = performedDate.getTime();
      }
      if (batch.status === 'COMPLETED') {
        expect(batch.completedDate!.getTime()).toBeGreaterThan(previousDate);
        expect(batch.completedDate!.getTime()).toBeLessThanOrEqual(asOf.getTime());
      }
    }
  });

  it('keeps the full dataset in the perf profile', () => {
    const perf = buildFixtures(DEMO_SEED, asOf, village, 'perf');
    const workshops = buildWorkshops(asOf, village);
    expect(perf.showrooms).toEqual([...workshops.showrooms, ...showrooms]);
    expect(perf.products).toEqual([...workshops.products, ...products]);
    expect(perf.batches).toEqual([...workshops.batches, ...batches]);
    expect(perf.hiddenShowroomIds).toEqual([]);
    expect(perf.hiddenProductIds).toEqual([]);
  });

  it('picks the profile from --perf or SEED_PROFILE, demo by default', () => {
    expect(seedProfile([], undefined)).toBe('demo');
    expect(seedProfile(['node', 'seed', '--perf'], undefined)).toBe('perf');
    expect(seedProfile([], 'perf')).toBe('perf');
  });

  it('repeats the same fixtures with the same seed and date', () => {
    const repeated = buildShowrooms(DEMO_SEED, asOf, village);
    expect(repeated).toEqual(showrooms);
    expect(buildCatalog(DEMO_SEED, asOf, repeated)).toEqual({ products, batches });
    expect(buildShowrooms(DEMO_SEED + 1, asOf, village)).not.toEqual(showrooms);
    expect(buildCatalog(DEMO_SEED + 1, asOf, repeated).products).not.toEqual(products);
  });
});

describe('buildFixtures demo profile', () => {
  const demo = buildFixtures(DEMO_SEED, asOf, village, 'demo');
  const workshops = loadWorkshops();
  const visible = demo.showrooms.filter(
    ({ user, showroom }) => user.status === 'ACTIVE' && showroom.status === 'PUBLISHED',
  );

  it('shows only the workshop fixtures and keeps the generated households private', () => {
    expect(visible.map(({ showroom }) => showroom.name)).toEqual(workshops.map(({ name }) => name));
    expect(new Set(visible.map(({ showroom }) => showroom.coverImageId)).size).toBe(visible.length);
    expect(demo.showrooms.filter(({ user }) => user.status === 'LOCKED')).toHaveLength(1);
    expect(demo.showrooms.filter(({ showroom }) => showroom.status === 'DRAFT')).toHaveLength(1);
    expect(demo.showrooms.some(({ user }) => user.id === DEMO_OWNER_ID)).toBe(true);
    expect(demo.hiddenShowroomIds).toHaveLength(
      showrooms.length - 2 + Object.keys(RETIRED_WORKSHOPS).length,
    );
    expect(demo.hiddenShowroomIds).toContain(fixtureId('showroom:workshop:xuong-hoa-an-minh-hoa'));
    for (const { showroom, gallery, categories, stages } of visible) {
      expect(slugify(showroom.name)).toBe(showroom.slug);
      expect(showroom.story.length).toBeGreaterThanOrEqual(50);
      expect(gallery.length).toBeGreaterThanOrEqual(3);
      expect(gallery.length).toBeLessThanOrEqual(12);
      expect(new Set(gallery).size).toBe(gallery.length);
      expect(categories.every((category) => CATEGORIES.includes(category))).toBe(true);
      expect(stages).toEqual(STAGES);
      expect(distanceKm(village, { lat: showroom.latitude, lng: showroom.longitude })).toBeLessThan(
        5,
      );
    }
  });

  it('pairs every workshop product with its own photos and valid fields', () => {
    const files = new Set(workshopImages().map(({ file }) => file));
    for (const { products: list } of workshops) {
      for (const product of list) {
        expect(CATEGORIES).toContain(product.category);
        expect(product.name.length).toBeLessThanOrEqual(120);
        expect(product.dimensions.length).toBeLessThanOrEqual(100);
        expect(product.images.length).toBeGreaterThanOrEqual(1);
        expect(product.images.length).toBeLessThanOrEqual(5);
        product.images.forEach((file) => expect(files).toContain(file));
      }
    }
    for (const file of files) expect(existsSync(path.join(ASSET_DIR, file))).toBe(true);
  });

  it('keeps image paths distinct across gallery, product and news roles', () => {
    const gallery = new Set(workshops.flatMap((workshop) => workshop.gallery));
    const products = new Set(
      workshops.flatMap((workshop) => workshop.products.flatMap(({ images }) => images)),
    );
    expect({
      galleryAndProduct: [...gallery].filter((file) => products.has(file)),
      newsAndWorkshop: newsImages().filter((file) => gallery.has(file) || products.has(file)),
    }).toEqual({ galleryAndProduct: [], newsAndWorkshop: [] });
  });

  it('uses real workshops only with recorded consent, and marks the others as fictional', () => {
    const consented = [
      'quat-ba-thuan',
      'quat-chang-son',
      'quat-nghe-thuat-duong-van-doan',
      'quat-tu-tam',
    ];
    const consent = readFileSync(path.join(ASSET_DIR, 'XIN-PHEP.md'), 'utf8');
    for (const { slug, source } of workshops) {
      if (consented.includes(slug)) continue;
      expect(source, slug).toContain('hư cấu');
      expect(consent, slug).toContain(`workshops/${slug}/`);
    }
  });

  it('provides a fictional public workshop with a batch for K7', () => {
    const workshop = workshops.find(({ slug }) => slug === K7_WORKSHOP.slug)!;
    expect(workshop.source).toContain('hư cấu');
    expect(
      workshop.gallery.every((file) => file.startsWith(`workshops/${K7_WORKSHOP.slug}/`)),
    ).toBe(true);
    const fixture = visible.find(({ showroom }) => showroom.name === workshop.name)!;
    expect(fixture.showroom.status).toBe('PUBLISHED');
    const batchId = fixtureId(`batch:workshop:${K7_WORKSHOP.slug}:${K7_WORKSHOP.batch}`);
    const batch = demo.batches.find(({ id }) => id === batchId)!;
    expect(batch.showroomId).toBe(fixture.showroom.id);
    // Khóa hộ xong khách vẫn thấy nhật ký, nên lô này không được để trống.
    expect(batch.milestones).toHaveLength(9);
    // K2 vẫn là lô đầu tiên: xưởng hư cấu sắp sau các xưởng thật.
    expect(demo.batches[0]!.showroomId).not.toBe(fixture.showroom.id);
  });

  it('keeps products and batches consistent, with a 9-milestone batch first', () => {
    const kept = new Set(demo.showrooms.map(({ showroom }) => showroom.id));
    const productIds = new Set(demo.products.map(({ id }) => id));
    expect(demo.products.every(({ showroomId }) => kept.has(showroomId))).toBe(true);
    expect(demo.batches.every(({ productId }) => productIds.has(productId))).toBe(true);
    const [first] = demo.batches;
    // K2 đứng đầu dù xưởng khác (sắp trước theo slug) cũng có lô: seed in URL của lô đầu tiên.
    expect(first!.id).toBe(fixtureId(`batch:workshop:${K2_WORKSHOP.slug}:${K2_WORKSHOP.batch}`));
    expect(first!.milestones).toHaveLength(9);
    expect(first!.milestones.every(({ imageIds }) => imageIds.length === 2)).toBe(true);
    // K2: mỗi công đoạn có ảnh riêng, không dùng lại ảnh trong cùng lô.
    expect(new Set(first!.milestones.flatMap(({ imageIds }) => imageIds)).size).toBe(18);
    expect(demo.batches.some(({ milestones }) => milestones.length === 0)).toBe(true);
    expect(demo.batches.some(({ status }) => status === 'COMPLETED')).toBe(true);
    const hidden = new Set(
      demo.products.filter(({ status }) => status === 'HIDDEN').map(({ id }) => id),
    );
    expect(demo.batches.some(({ productId }) => hidden.has(productId))).toBe(true);
    for (const batch of demo.batches) {
      let previous = batch.startDate.getTime() - 1;
      for (const { performedDate, stageName } of batch.milestones) {
        expect(STAGES).toContain(stageName);
        expect(performedDate.getTime()).toBeGreaterThan(previous);
        expect(performedDate.getTime()).toBeLessThanOrEqual(asOf.getTime());
        previous = performedDate.getTime();
      }
      if (batch.completedDate)
        expect(batch.completedDate.getTime()).toBeLessThanOrEqual(asOf.getTime());
    }
    expect(demo.hiddenProductIds.some((id) => productIds.has(id))).toBe(false);
    for (const { showroom } of demo.showrooms) {
      const collection = demo.products.filter(({ showroomId }) => showroomId === showroom.id);
      expect(
        collection.map(({ collectionOrder }) => collectionOrder).sort((a, b) => a - b),
      ).toEqual(collection.map((_, index) => index + 1));
      expect(
        collection.filter(({ featuredOrder }) => featuredOrder !== null).length,
      ).toBeLessThanOrEqual(6);
    }
  });
});
