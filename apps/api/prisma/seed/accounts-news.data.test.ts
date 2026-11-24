import { describe, expect, it } from 'vitest';
import { createInput } from '../../src/modules/news/news.schemas';
import { artisans, buyers, DEMO_BUYER_IDS } from './accounts.data';
import { articles } from './news.data';
import { fixtureId } from './seed.data';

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
  it('covers all four types, with eleven published articles, two pins and one draft', () => {
    expect(new Set(articles.map((row) => row.id)).size).toBe(12);
    expect(new Set(articles.map((row) => row.type)).size).toBe(4);
    expect(articles.filter((row) => row.status === 'DRAFT')).toHaveLength(1);
    expect(articles.filter((row) => row.status === 'PUBLISHED')).toHaveLength(11);
    expect(articles.filter((row) => row.isPinned)).toHaveLength(2);
    for (const row of articles) {
      expect(row.isPinned && row.daysAgo === null).toBe(false);
      expect(row.daysAgo === null || (row.daysAgo >= 0 && row.daysAgo < 30)).toBe(true);
      expect(row.content.split('\n\n').filter(Boolean).length).toBeGreaterThanOrEqual(2);
      expect(createInput({ ...row, status: 'PUBLISHED' }).content).toBe(row.content);
    }
  });
});
