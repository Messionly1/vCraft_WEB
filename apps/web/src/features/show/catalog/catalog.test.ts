import { describe, expect, it } from 'vitest';
import { catalogItems, catalogPages, coverLead, moreProductsNote } from './catalog';

describe('catalogItems', () => {
  it('puts featured products first and lists each product once', () => {
    const items = catalogItems(
      [{ id: 'b', name: 'B' }],
      [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
        { id: 'c', name: 'C' },
      ],
    );
    expect(items.map((item) => [item.id, item.featured])).toEqual([
      ['b', true],
      ['a', false],
      ['c', false],
    ]);
  });

  it('counts a featured product outside the first 24 once, so the "more" note stays right', () => {
    const products = Array.from({ length: 24 }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
    const items = catalogItems([{ id: 'late', name: 'Late' }], products);
    expect(items).toHaveLength(25);
    expect(moreProductsNote(27, items.length)).toBe('Còn 2 mẫu khác trên showroom');
  });
});

describe('catalogPages', () => {
  it('fills pages of nine and leaves the rest on the last page', () => {
    const pages = catalogPages(Array.from({ length: 20 }, (_, i) => i));
    expect(pages.map((page) => page.length)).toEqual([9, 9, 2]);
    expect(catalogPages([])).toEqual([]);
  });
});

describe('coverLead', () => {
  it('keeps a short first paragraph whole', () => {
    expect(coverLead('Xưởng nhỏ.\n\nĐoạn hai.')).toBe('Xưởng nhỏ.');
  });

  it('cuts a long paragraph at the last sentence that fits', () => {
    const story = `${'Câu một rất dài. '.repeat(20)}`;
    const lead = coverLead(story, 100);
    expect(lead.endsWith('.')).toBe(true);
    expect(lead.length).toBeLessThanOrEqual(100);
  });

  it('falls back to a word boundary with an ellipsis', () => {
    const lead = coverLead('một hai ba bốn năm sáu bảy tám chín mười', 20);
    expect(lead).toBe('một hai ba bốn năm…');
  });
});

describe('moreProductsNote', () => {
  it('only speaks when the API held products back', () => {
    expect(moreProductsNote(30, 24)).toBe('Còn 6 mẫu khác trên showroom');
    expect(moreProductsNote(24, 24)).toBe('');
  });
});
