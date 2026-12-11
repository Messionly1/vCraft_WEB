import { describe, expect, it } from 'vitest';
import { accountInitial, accountLinks } from './accountNavigation';

describe('account navigation', () => {
  it('respects role and account gates', () => {
    expect(accountLinks({ role: 'BUYER', mustChangePassword: false })[0]?.to).toBe(
      '/mua-si/yeu-cau',
    );
    expect(
      accountLinks({
        role: 'ARTISAN',
        artisanProfileStatus: 'PENDING',
        mustChangePassword: false,
      })[0]?.to,
    ).toBe('/xuong/ho-so');
    expect(accountLinks({ role: 'ADMIN', mustChangePassword: true })).toEqual([
      { to: '/tai-khoan', label: 'Đổi mật khẩu' },
    ]);
  });

  it('uses the first character for the seal', () => {
    expect(accountInitial('  Đức An')).toBe('Đ');
    expect(accountInitial('')).toBe('V');
  });
});
