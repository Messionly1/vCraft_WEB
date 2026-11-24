import { describe, expect, it } from 'vitest';
import { parseAccountsQuery, validateAccountReason } from './accounts';

describe('parseAccountsQuery', () => {
  it.each(['', 'role=ADMIN&status=pending&page=0', 'page=-2', 'page=2.5', 'page=x', 'page=1e99'])(
    'defaults missing or invalid filters in "%s"',
    (search) => {
      expect(parseAccountsQuery(new URLSearchParams(search))).toEqual({
        role: 'ALL',
        status: 'ALL',
        page: 1,
        q: '',
      });
    },
  );

  it.each([
    ['ARTISAN', 'LOCKED'],
    ['BUYER', 'ACTIVE'],
    ['ALL', 'ALL'],
  ])('reads %s and %s and limits the keyword', (role, status) => {
    const params = new URLSearchParams({ role, status, page: '3', q: 'a'.repeat(101) });
    expect(parseAccountsQuery(params)).toEqual({ role, status, page: 3, q: 'a'.repeat(100) });
  });
});

describe('validateAccountReason', () => {
  it.each(['', '          ', ' 123456789 '])('rejects a short lock reason', (value) => {
    expect(validateAccountReason('lock', value)).toBe('Vui lòng nhập lý do (ít nhất 10 ký tự).');
  });

  it('measures the trimmed lock reason at both limits', () => {
    expect(validateAccountReason('lock', ' 1234567890 ')).toBeUndefined();
    expect(validateAccountReason('lock', 'a'.repeat(500) + ' ')).toBeUndefined();
    expect(validateAccountReason('lock', 'a'.repeat(501))).toBeTruthy();
  });

  it('allows an optional unlock note of up to 500 characters', () => {
    expect(validateAccountReason('unlock', '')).toBeUndefined();
    expect(validateAccountReason('unlock', 'a')).toBeUndefined();
    expect(validateAccountReason('unlock', 'a'.repeat(500))).toBeUndefined();
    expect(validateAccountReason('unlock', 'a'.repeat(501))).toBeTruthy();
  });
});
