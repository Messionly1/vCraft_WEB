import { describe, expect, it } from 'vitest';
import { canRequestQuoteFromProduct } from './productQuoteAction';

describe('canRequestQuoteFromProduct', () => {
  it('shows the quick RFQ action to Buyers and Guests after auth resolves', () => {
    expect(canRequestQuoteFromProduct('authenticated', 'BUYER')).toBe(true);
    expect(canRequestQuoteFromProduct('guest', null)).toBe(true);
  });

  it('hides it while auth loads and from Artisan or Admin accounts', () => {
    expect(canRequestQuoteFromProduct('loading', null)).toBe(false);
    expect(canRequestQuoteFromProduct('authenticated', 'ARTISAN')).toBe(false);
    expect(canRequestQuoteFromProduct('authenticated', 'ADMIN')).toBe(false);
  });
});
