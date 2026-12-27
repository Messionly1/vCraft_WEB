import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEAF, leafFrame, ribAngles } from './fanShape';
import { RIBS_MARGIN, ribsImage, ribsSvg } from './ribs';

const count = (svg: string, pattern: RegExp) => svg.match(pattern)?.length ?? 0;

describe('fan ribs image', () => {
  it('draws every pleat, rib and both guards', () => {
    const svg = ribsSvg();
    const pleats = LEAF.outerSteps - 2;
    expect(count(svg, /M[\d.-]+ [\d.-]+L/g)).toBe(pleats + LEAF.outerSteps + 2);
    expect(count(svg, /<circle /g)).toBe(1);
    expect(svg).not.toContain('NaN');
  });

  it('keeps the guards inside the drawn box, with room for their stroke', () => {
    const { pivot, radius } = leafFrame();
    const reach = 1.02 * radius * Math.sin(ribAngles().at(-1)!);
    expect(pivot.x + reach).toBeLessThan(1 + RIBS_MARGIN);
    expect(pivot.x - reach).toBeGreaterThan(-RIBS_MARGIN);
  });

  it('uses the same margin as the stylesheet', () => {
    const css = readFileSync(new URL('./fanWall.css', import.meta.url), 'utf8');
    const rule = /\.vc-leaf-ribs \{[^}]*\}/.exec(css)?.[0];
    expect(rule).toContain(`inset: -${RIBS_MARGIN * 100}%`);
  });

  it('is a CSS url with nothing left to break out of the quotes', () => {
    const value = ribsImage();
    expect(value).toMatch(/^url\("data:image\/svg\+xml,[^"\s]+"\)$/);
  });
});
