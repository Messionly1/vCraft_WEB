import { describe, expect, it } from 'vitest';
import { ApiError } from '../../shared/api/client';
import { submissionError, validate } from './formValidation';

const buyer = { email: 'buyer@example.com', password: 'quat2026', displayName: 'An' };

describe('credential validation', () => {
  it('accepts a registration with or without a phone number', () => {
    expect(validate('register', buyer)).toBeNull();
    expect(validate('register', { ...buyer, phone: '0912345678' })).toBeNull();
  });

  it('counts accented letters as letters, matching the server policy', () => {
    expect(validate('register', { ...buyer, password: 'ươđêôă12' })).toBeNull();
  });

  it.each([
    ['email', 'bad'],
    ['email', 'a'.repeat(250) + '@ex.vn'],
    ['password', 'quat123'],
    ['password', '12345678'],
    ['password', 'abcdefgh'],
    ['password', 'a'.repeat(72) + '1'],
    ['displayName', 'A'],
    ['displayName', 'A'.repeat(61)],
    ['phone', '09123'],
    ['phone', '1912345678'],
  ])('flags invalid %s', (field, value) => {
    expect(validate('register', { ...buyer, [field]: value })?.fields).toHaveProperty(field);
  });

  it('accepts 1–72 password characters at login', () => {
    for (const password of ['1', 'a'.repeat(72)]) {
      expect(validate('login', { ...buyer, password })).toBeNull();
    }
    for (const password of ['', 'a'.repeat(73)]) {
      expect(validate('login', { ...buyer, password })?.fields.password).toBeDefined();
    }
  });
});

describe('API errors', () => {
  it.each([
    'ERR-AUTH-04',
    'ERR-AUTH-05',
    'ERR-AUTH-06',
    'ERR-AUTH-07',
    'ERR-AUTH-08',
    'ERR-AUTH-11',
    'ERR-SYS-02',
  ])('preserves the server message for %s', (code) => {
    const error = new ApiError(400, code, 'Thông báo từ máy chủ');
    expect(submissionError(error).message).toBe(error.message);
  });

  it('places field details next to their inputs', () => {
    const detail = { field: 'phone', code: 'ERR-AUTH-11', message: 'Số điện thoại chưa hợp lệ.' };
    const error = new ApiError(400, detail.code, 'Thông tin chưa hợp lệ.', { fields: [detail] });
    expect(submissionError(error).fields).toEqual({ phone: detail.message });
  });
});
