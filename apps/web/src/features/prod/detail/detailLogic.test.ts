import { describe, expect, it } from 'vitest';
import {
  QTY_MAX,
  QTY_MIN,
  SLIDER_MAX,
  bundles,
  estimatorValues,
  niceQuantity,
  normalizeEstimatorQuantity,
  quantityToSlider,
  sealLines,
  sliderToQuantity,
  typeEstimatorQuantity,
} from './detailLogic';
import { parseQuantityParam } from '../../../shared/lib/quoteQuantity';

describe('sealLines', () => {
  it('puts two words on each line', () => {
    expect(sealLines('Xưởng quạt Hòa An')).toEqual([
      ['Xưởng', 'quạt'],
      ['Hòa', 'An'],
    ]);
  });

  it('drops dashes and generic words of long names, keeps at most 3 lines', () => {
    const lines = sealLines('Cơ sở quạt bà Nguyễn Thị Thuận – Chàng Sơn');
    expect(lines.length).toBeLessThanOrEqual(3);
    expect(lines.flat()).toContain('Thuận');
    expect(lines.flat()).not.toContain('–');
  });

  it('handles a one-word name', () => {
    expect(sealLines('Từ')).toEqual([['Từ']]);
  });
});

describe('wholesale estimator', () => {
  it('maps the slider ends to 100 and 10.000', () => {
    expect(sliderToQuantity(0)).toBe(QTY_MIN);
    expect(sliderToQuantity(SLIDER_MAX)).toBe(QTY_MAX);
  });

  it('round-trips a quantity through the slider', () => {
    for (const q of [100, 500, 1000, 2000, 5000, 10000]) {
      expect(Math.abs(sliderToQuantity(quantityToSlider(q)) - q) / q).toBeLessThan(0.06);
    }
  });

  it('rounds to friendly steps', () => {
    expect(niceQuantity(437)).toBe(450);
    expect(niceQuantity(2340)).toBe(2300);
    expect(niceQuantity(7777)).toBe(8000);
    expect(niceQuantity(50_000)).toBe(QTY_MAX);
  });

  it('counts bundles of 100', () => {
    expect(bundles(100)).toBe(1);
    expect(bundles(150)).toBe(2);
    expect(bundles(0)).toBe(0);
  });

  it('keeps slider, reference total and RFQ handoff derived from one quantity', () => {
    for (const quantity of [500, 1000, 2000, 5000]) {
      expect(estimatorValues(quantity, 'product id', 25_000)).toEqual({
        sliderValue: quantityToSlider(quantity),
        total: quantity * 25_000,
        quoteUrl: `/mua-si/yeu-cau/moi?referenceProductId=product%20id&soLuong=${quantity}`,
      });
    }
  });

  it('preserves every typed digit and supports the RFQ quantity maximum', () => {
    for (const [digits, expected] of [
      ['500', [5, 50, 500]],
      ['2500', [2, 25, 250, 2500]],
      ['3333', [3, 33, 333, 3333]],
      ['1000000', [1, 10, 100, 1000, 10000, 100000, 1000000]],
    ] as const) {
      let typed = '';
      let quantity = 1000;
      for (const [index, digit] of [...digits].entries()) {
        typed += digit;
        const next = typeEstimatorQuantity(typed, quantity);
        expect(next.input).toBe(typed);
        expect(next.quantity).toBe(expected[index]);
        quantity = next.quantity;
      }
    }
  });

  it('clamps only on commit and keeps invalid intermediate input available for editing', () => {
    expect(typeEstimatorQuantity('', 500)).toEqual({ input: '', quantity: 500 });
    expect(typeEstimatorQuantity('0', 500)).toEqual({ input: '0', quantity: 500 });
    expect(typeEstimatorQuantity('1000001', 500)).toEqual({ input: '1000001', quantity: 500 });
    expect(normalizeEstimatorQuantity('', 500)).toBe(500);
    expect(normalizeEstimatorQuantity('0', 500)).toBe(1);
    expect(normalizeEstimatorQuantity('1000001', 500)).toBe(1_000_000);
    expect(normalizeEstimatorQuantity('not a number', 500)).toBe(500);
  });
});

describe('parseQuantityParam', () => {
  it('accepts whole numbers within the RFQ limits only', () => {
    expect(parseQuantityParam('2000')).toBe(2000);
    expect(parseQuantityParam('0')).toBeNull();
    expect(parseQuantityParam('1000001')).toBeNull();
    expect(parseQuantityParam('12.5')).toBeNull();
    expect(parseQuantityParam('-3')).toBeNull();
    expect(parseQuantityParam(null)).toBeNull();
  });
});
