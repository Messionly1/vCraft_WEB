import { describe, expect, it } from 'vitest';
import { shotGuideFor } from '../shot/shotGuide';
import { PAGE, clampTagCount, defaultTagCount, pageCount, tagCell, tagsPerPage } from './tags';

describe('fan handle tags', () => {
  it('fits whole tags inside the printable A4 area', () => {
    for (const size of [20, 30, 40] as const) {
      const { width, height } = tagCell(size);
      const { cols, rows } = tagsPerPage(size);
      expect(cols * width).toBeLessThanOrEqual(PAGE.width);
      expect(rows * height).toBeLessThanOrEqual(PAGE.height);
      expect(cols).toBeGreaterThan(0);
    }
    expect(tagsPerPage(20).perPage).toBeGreaterThan(tagsPerPage(40).perPage);
  });

  it('defaults to one tag per fan, at most one page', () => {
    expect(defaultTagCount(5, 20)).toBe(5);
    expect(defaultTagCount(10_000, 20)).toBe(tagsPerPage(20).perPage);
    expect(clampTagCount(0)).toBe(1);
    expect(clampTagCount(Number.NaN)).toBe(1);
    expect(clampTagCount(9999)).toBe(500);
    expect(pageCount(tagsPerPage(30).perPage + 1, 30)).toBe(2);
  });
});

describe('shot guide', () => {
  it('matches the template stages by name and falls back for own stages', () => {
    expect(shotGuideFor('Chẻ & vót nan').kind).toBe('hands');
    expect(shotGuideFor('Phơi / sấy nan').kind).toBe('wide');
    expect(shotGuideFor('Vẽ / in hoa văn').kind).toBe('detail');
    expect(shotGuideFor('Sơn dầu').kind).toBe('hands');
    expect(shotGuideFor(undefined).tip).toBeTruthy();
  });
});
