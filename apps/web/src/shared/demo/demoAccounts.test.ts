import { describe, expect, it } from 'vitest';
import { accountForKey, demoPasswords, isTypingTarget, usableAccounts } from './demoAccounts';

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

describe('isTypingTarget', () => {
  // A stand-in element: `closest` answers whether it sits in a field (tests run without a DOM).
  const el = (inField: boolean) => ({ closest: () => (inField ? {} : null) }) as unknown as Element;

  it('skips shortcuts while typing in a field', () => {
    expect(isTypingTarget(el(true))).toBe(true);
    expect(isTypingTarget(el(false))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
    expect(isTypingTarget({} as EventTarget)).toBe(false);
  });
});
