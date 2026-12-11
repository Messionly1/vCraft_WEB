import { describe, expect, it } from 'vitest';
import { accountForKey, demoPasswords, usableAccounts } from './demoAccounts';

describe('demo accounts', () => {
  it('is off without a member password', () => {
    expect(demoPasswords({})).toBeNull();
    expect(demoPasswords({ VITE_DEMO_PASSWORD: '' })).toBeNull();
    expect(demoPasswords({ VITE_DEMO_PASSWORD: 'x' })).toEqual({ member: 'x', admin: undefined });
  });

  it('hides the admin when its password is missing', () => {
    expect(usableAccounts({ member: 'x' }).some(({ admin }) => admin)).toBe(false);
    expect(usableAccounts({ member: 'x', admin: 'y' }).at(-1)?.key).toBe('admin');
  });

  it('maps Alt+digit to an account', () => {
    const accounts = usableAccounts({ member: 'x', admin: 'y' });
    expect(
      accountForKey({ altKey: true, ctrlKey: false, metaKey: false, key: '2' }, accounts)?.key,
    ).toBe('buyer');
    expect(
      accountForKey({ altKey: false, ctrlKey: false, metaKey: false, key: '2' }, accounts),
    ).toBeUndefined();
    expect(
      accountForKey({ altKey: true, ctrlKey: false, metaKey: false, key: 'a' }, accounts),
    ).toBeUndefined();
  });
});
