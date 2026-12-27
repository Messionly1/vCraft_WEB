import { describe, expect, it } from 'vitest';
import { safeReturnTo } from './returnTo';

describe('safeReturnTo', () => {
  it.each(['/', '/san-yeu-cau', '/san-yeu-cau?a=1#b', '/ban-do?q=Ch%C3%A0ng+S%C6%A1n'])(
    'preserves %s',
    (path) => expect(safeReturnTo(path)).toBe(path),
  );

  it.each([
    null,
    undefined,
    '',
    'relative',
    '//evil.com',
    'https://x',
    'javascript:void(0)',
    '/\\evil',
    '/dang-nhap',
    '/dang-nhap?a=1#b',
    '/dang-ky',
    '/dang-ky/nghe-nhan',
    '/dang-ky-moi',
    '/foo/../DANG-NHAP/',
    '/%64ang-ky',
    '/foo/..//evil.com',
    '/\t/evil.com',
  ])('rejects %s', (raw) => expect(safeReturnTo(raw)).toBeNull());
});
