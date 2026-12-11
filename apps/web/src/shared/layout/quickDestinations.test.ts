import { describe, expect, it } from 'vitest';
import { findDestinations, quickDestinations } from './quickDestinations';

describe('quick navigation', () => {
  it('never offers private routes to guest or wrong role', () => {
    expect(quickDestinations(null).some(({ to }) => to.startsWith('/xuong'))).toBe(false);
    expect(
      quickDestinations({ role: 'BUYER', mustChangePassword: false }).some(({ to }) =>
        to.startsWith('/quan-tri'),
      ),
    ).toBe(false);
    expect(
      quickDestinations({ role: 'ADMIN', mustChangePassword: false }).some(({ to }) =>
        to.startsWith('/mua-si'),
      ),
    ).toBe(false);
  });

  it('honors account gates', () => {
    expect(
      quickDestinations({
        role: 'ARTISAN',
        artisanProfileStatus: 'PENDING',
        mustChangePassword: false,
      }).some(({ to }) => to === '/xuong/bao-gia'),
    ).toBe(false);
    expect(
      quickDestinations({ role: 'BUYER', mustChangePassword: true }).map(({ to }) => to),
    ).toEqual(['/tai-khoan']);
  });

  it('finds Vietnamese names without accents', () => {
    expect(findDestinations(quickDestinations(null), 'ban do').map(({ to }) => to)).toEqual([
      '/ban-do',
    ]);
  });
});
