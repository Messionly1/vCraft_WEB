import { describe, expect, it } from 'vitest';
import { DEFAULT_DESIGN, TITLE_MAX, cleanTitle, designSummary } from './design';

describe('fan design', () => {
  it('cleans the rim words', () => {
    expect(cleanTitle('  Công ty   An Phát  ')).toBe('Công ty An Phát');
    expect(cleanTitle('x'.repeat(40))).toHaveLength(TITLE_MAX);
  });

  it('describes the design for the quote request', () => {
    const text = designSummary({
      pattern: 'hoa-dao',
      paper: 'lua-do',
      tassel: 'vang',
      text: 'Công ty An Phát',
    });
    expect(text).toContain('mặt lụa đỏ son');
    expect(text).toContain('tranh hoa đào, chim én');
    expect(text).toContain('"Công ty An Phát"');
    expect(text).toContain('tua vàng');
    expect(text.length).toBeGreaterThanOrEqual(30);
    expect(designSummary(DEFAULT_DESIGN)).toContain('không in chữ riêng');
  });
});
