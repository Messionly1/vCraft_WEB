import { describe, expect, it } from 'vitest';
import { PASSWORD_POLICY, validatePassword, validateProfile } from './profileValidation';

describe('validateProfile', () => {
  it('accepts a trimmed name and an optional phone for a buyer', () => {
    expect(validateProfile({ displayName: '  Trường THPT A ' }, 'BUYER')).toEqual({});
    expect(validateProfile({ displayName: 'AB', phone: '0912345678' }, 'BUYER')).toEqual({});
  });

  it('rejects short / long names and malformed phones', () => {
    expect(validateProfile({ displayName: ' A ' }, 'BUYER').displayName).toBeDefined();
    expect(validateProfile({ displayName: 'x'.repeat(61) }, 'BUYER').displayName).toBeDefined();
    expect(validateProfile({ displayName: 'Valid', phone: '12345' }, 'BUYER').phone).toBeDefined();
  });

  it('requires a phone for an artisan', () => {
    expect(validateProfile({ displayName: 'Hộ quạt A' }, 'ARTISAN').phone).toBeDefined();
  });
});

describe('validatePassword', () => {
  const ok = { currentPassword: 'oldPass1', newPassword: 'NewFan2026', confirm: 'NewFan2026' };

  it('accepts a valid change', () => {
    expect(validatePassword(ok)).toEqual({});
  });

  it.each(['short1', 'onlyletters', '12345678', 'a1'.repeat(37)])(
    'rejects %s by policy',
    (newPassword) => {
      expect(validatePassword({ ...ok, newPassword, confirm: newPassword }).newPassword).toBe(
        PASSWORD_POLICY,
      );
    },
  );

  it('rejects reuse, a missing current password and a mismatched confirmation', () => {
    expect(
      validatePassword({ ...ok, newPassword: 'oldPass1', confirm: 'oldPass1' }).newPassword,
    ).toMatch(/khác/);
    expect(validatePassword({ ...ok, currentPassword: '' }).currentPassword).toBeDefined();
    expect(validatePassword({ ...ok, confirm: 'other' }).confirm).toBeDefined();
  });
});
