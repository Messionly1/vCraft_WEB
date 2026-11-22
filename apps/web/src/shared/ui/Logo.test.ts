import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Logo } from './Logo';

describe('Logo', () => {
  it.each(['full', 'mark'] as const)('gắn tên truy cập vCraft cho biến thể %s', (variant) => {
    const markup = renderToStaticMarkup(createElement(Logo, { variant }));

    expect(markup).toContain('role="img"');
    expect(markup).toContain('aria-label="vCraft"');
    expect(markup).toContain('<path');
  });

  it('hiện chữ vCraft cùng hình quạt ở bản đầy đủ 160 px', () => {
    const markup = renderToStaticMarkup(createElement(Logo, { variant: 'full', size: 160 }));

    expect(markup).toContain('width="160" height="48"');
    expect(markup).toContain('class="font-display font-bold"');
    expect(markup).toContain('>vCraft</text>');
  });

  it('hiện riêng hình quạt vuông ở cỡ 24 px', () => {
    const markup = renderToStaticMarkup(createElement(Logo, { variant: 'mark', size: 24 }));

    expect(markup).toContain('width="24" height="24"');
    expect(markup).not.toContain('<text');
  });
});
