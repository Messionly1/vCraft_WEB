import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { WholesaleEstimator } from './WholesaleEstimator';

describe('WholesaleEstimator', () => {
  it('renders its default quantity consistently and exposes the real slider value', () => {
    const markup = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(WholesaleEstimator, {
          productId: 'product-id',
          name: 'Quạt vải in hoa văn nhiều màu',
          price: 25_000,
          canQuote: true,
        }),
      ),
    );

    expect(markup).toContain('value="500"');
    expect(markup).toContain('aria-valuemin="100"');
    expect(markup).toContain('aria-valuemax="10000"');
    expect(markup).toContain('aria-valuenow="1000"');
    expect(markup).toContain('aria-valuetext="1.000 chiếc"');
    expect(markup).toContain('min="100"');
    expect(markup).toContain('max="10000"');
    expect(markup).toContain('value="1000"');
    expect(markup).toContain('25.000.000');
    expect(markup).toContain('Yêu cầu báo giá cho 1.000 chiếc');
    expect(markup).toContain('referenceProductId=product-id&amp;soLuong=1000');
  });
});
