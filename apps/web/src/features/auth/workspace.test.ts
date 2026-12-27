import { describe, expect, it } from 'vitest';
import { homeFor } from '../../shared/auth/workspace';

describe('homeFor', () => {
  const buyer = { role: 'BUYER', mustChangePassword: false } as const;

  it('opens buyer and admin workspaces', () => {
    expect(homeFor(buyer)).toBe('/mua-si/yeu-cau');
    expect(homeFor({ ...buyer, role: 'ADMIN' })).toBe('/quan-tri');
  });

  it.each([
    ['APPROVED', '/xuong'],
    ['PENDING', '/xuong/ho-so'],
    ['REJECTED', '/xuong/ho-so'],
  ] as const)('routes an artisan with %s status', (artisanProfileStatus, expected) => {
    expect(homeFor({ ...buyer, role: 'ARTISAN', artisanProfileStatus })).toBe(expected);
  });

  it('prefers a safe return path over the workspace', () => {
    expect(homeFor(buyer, '/san-yeu-cau?a=1#b')).toBe('/san-yeu-cau?a=1#b');
    expect(homeFor(buyer, '//evil.com')).toBe('/mua-si/yeu-cau');
  });

  it('requires a password change even with a return path', () => {
    expect(homeFor({ ...buyer, mustChangePassword: true }, '/ban-do')).toBe('/tai-khoan');
  });
});
