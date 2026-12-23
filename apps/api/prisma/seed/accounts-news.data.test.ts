import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createInput } from '../../src/modules/news/news.schemas';
import { artisans, buyers, DEMO_BUYER_IDS } from './accounts.data';
import { articles, newsImages } from './news.data';
import { fixtureId, workshopImageId } from './seed.data';
import { ASSET_DIR } from './seed.workshops';

describe('demo account fixtures', () => {
  it('provides six stable wholesale buyer IDs and one locked account', () => {
    expect(DEMO_BUYER_IDS).toEqual(
      Array.from({ length: 6 }, (_, i) => fixtureId(`buyer:${i + 1}`)),
    );
    expect(buyers.filter((row) => row.status === 'LOCKED').map((row) => row.email)).toEqual([
      'buyer6@demo.vcraft.vn',
    ]);
    const accounts = [...buyers, ...artisans];
    expect(new Set(accounts.map((row) => row.email)).size).toBe(12);
    expect(accounts.every((row) => /^09\d{8}$/.test(row.phone))).toBe(true);
  });

  it('includes both a rejected profile and a pending third submission', () => {
    const histories = artisans.map(({ history }) => history.map((row) => row.decision));
    expect(histories.filter((row) => row.length === 1 && row[0] === 'PENDING')).toHaveLength(3);
    expect(histories).toContainEqual(['REJECTED']);
    expect(histories).toContainEqual(['REJECTED', 'REJECTED', 'PENDING']);
    expect(histories).toContainEqual(['APPROVED']);
    expect(artisans.filter(({ history }) => history[0]!.daysAgo === 0)).toHaveLength(1);
    expect(new Set(artisans.map((row) => row.nationalId)).size).toBe(6);
    expect(artisans.every((row) => /^0000008\d{5}$/.test(row.nationalId))).toBe(true);
  });
});

describe('demo news fixtures', () => {
  it('covers all four types, with sixteen published articles, two pins and one draft', () => {
    expect(new Set(articles.map((row) => row.id)).size).toBe(17);
    expect(new Set(articles.map((row) => row.type)).size).toBe(4);
    expect(articles.filter((row) => row.status === 'DRAFT')).toHaveLength(1);
    expect(articles.filter((row) => row.status === 'PUBLISHED')).toHaveLength(16);
    expect(articles.filter((row) => row.isPinned)).toHaveLength(2);
    for (const row of articles) {
      expect(row.isPinned && row.daysAgo === null).toBe(false);
      expect(row.daysAgo === null || (row.daysAgo >= 0 && row.daysAgo < 30)).toBe(true);
      expect(row.content.split('\n\n').filter(Boolean).length).toBeGreaterThanOrEqual(2);
      const images = row.images.map((file) => ({ mediaId: workshopImageId(file), alt: row.title }));
      expect(createInput({ ...row, status: 'PUBLISHED', images }).content).toBe(row.content);
    }
  });

  it('uses existing assets and keeps the image count within the news limit', () => {
    for (const file of newsImages())
      expect(existsSync(path.join(ASSET_DIR, file)), file).toBe(true);
    for (const { images } of articles) expect(images.length).toBeLessThanOrEqual(10);
    expect(
      [
        'hoc-sinh-trai-nghiem',
        'pho-di-bo',
        'gian-hang-xu-doai',
        'clb-nu-hoang-hai-phong',
        'ao-dai-san-phoi-quat',
      ].map((key) => articles.find(({ id }) => id === fixtureId(`news:${key}`))?.images.length),
    ).toEqual([3, 7, 3, 4, 4]);
  });
});
