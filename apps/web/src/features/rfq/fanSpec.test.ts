import { describe, expect, it } from 'vitest';
import { DEFAULT_SPEC, describeWithSpec, laborShares, readSpec, specSentence } from './fanSpec';

describe('fan spec line', () => {
  it('round-trips through the description', () => {
    const spec = { ribs: 24, ribCm: 33, face: 'lua' as const, logo: 'trai' as const };
    const text = describeWithSpec('Quạt quà tặng hội nghị.', spec)!;
    expect(text).toContain(specSentence(spec));
    expect(readSpec(text)).toEqual(spec);
  });

  it('replaces the old line instead of adding a second one', () => {
    const first = describeWithSpec('Mô tả.', DEFAULT_SPEC)!;
    const second = describeWithSpec(first, { ...DEFAULT_SPEC, ribs: 30 })!;
    expect(second.match(/Thông số chế tác/g)).toHaveLength(1);
    expect(readSpec(second)?.ribs).toBe(30);
  });

  it('keeps what the buyer wrote after the line on the same line', () => {
    const first = describeWithSpec('Quạt quà tặng.', DEFAULT_SPEC)!;
    const edited = `${first} Giao trước Tết.`;
    const again = describeWithSpec(edited, { ...DEFAULT_SPEC, ribs: 24 })!;
    expect(again).toContain('Giao trước Tết.');
    expect(again).toContain('24 nan');
    expect(readSpec(edited)?.ribs).toBe(DEFAULT_SPEC.ribs);
  });

  it('refuses to pass 5.000 characters', () => {
    expect(describeWithSpec('x'.repeat(4990), DEFAULT_SPEC)).toBeNull();
  });
});

describe('laborShares', () => {
  it('adds up to 100 % and gives silk more material weight', () => {
    const stages = ['Chẻ & vót nan', 'Bồi giấy / vải', 'Vẽ / in hoa văn'];
    const paper = laborShares(stages, 'giay-do');
    expect(paper.reduce((sum, s) => sum + s.percent, 0)).toBe(100);
    expect(laborShares(stages, 'lua')[0]!.percent).toBeGreaterThan(paper[0]!.percent);
  });
});
