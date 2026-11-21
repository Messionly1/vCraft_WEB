import { describe, expect, it } from 'vitest';
import {
  firstErrorStep,
  mapServerFields,
  matchesImageHeader,
  validateImages,
  validateText,
} from './validation';

describe('registration fields', () => {
  it('requires exactly twelve ASCII digits for national ID, allowing leading zeroes', () => {
    expect(validateText('nationalId', '012345678901')).toBeUndefined();
    for (const value of ['', '01234567890', '0123456789012', '01234567890a']) {
      expect(validateText('nationalId', value)).toBe('Số CCCD phải gồm đúng 12 chữ số.');
    }
  });

  it('requires a ten-digit local phone number starting with zero', () => {
    expect(validateText('phone', '0912345678')).toBeUndefined();
    for (const value of ['1912345678', '091234567', '09123456789', '091234567x']) {
      expect(validateText('phone', value)).toBeDefined();
    }
  });

  it('checks password length and requires a letter and a digit', () => {
    for (const value of ['đ1234567', 'a'.repeat(71) + '1'])
      expect(validateText('password', value)).toBeUndefined();
    for (const value of ['abc1234', 'a'.repeat(72) + '1', 'abcdefgh', '12345678']) {
      expect(validateText('password', value)).toBeDefined();
    }
  });

  it('checks the trimmed address and owner name at both length boundaries', () => {
    for (const [field, min, max] of [
      ['workshopAddress', 10, 200],
      ['ownerName', 2, 80],
    ] as const) {
      for (const n of [min, max]) expect(validateText(field, 'a'.repeat(n))).toBeUndefined();
      for (const n of [min - 1, max + 1])
        expect(validateText(field, 'a'.repeat(n) + ' ')).toBeDefined();
    }
  });

  it('requires an email and enforces the contract length limit', () => {
    expect(validateText('email', 'owner@example.org')).toBeUndefined();
    expect(validateText('email', 'owner')).toBeDefined();
    expect(validateText('email', 'a'.repeat(250) + '@example.org')).toBeDefined();
  });
});

describe('registration images', () => {
  const photo = { name: 'fan.jpg', type: 'image/jpeg', size: 10 * 1024 * 1024 };
  it('accepts up to five images per group and requires a workshop image', () => {
    expect(validateImages('workshopImages', [])).toBe('Cần ít nhất 1 ảnh xưởng.');
    expect(validateImages('certificateImages', [])).toBeUndefined();
    for (const field of ['workshopImages', 'certificateImages'] as const) {
      expect(validateImages(field, Array(5).fill(photo))).toBeUndefined();
      expect(validateImages(field, Array(6).fill(photo))).toBeDefined();
    }
  });

  it('checks MIME type and the 10 MB boundary on every file', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
      expect(validateImages('workshopImages', [{ ...photo, type }])).toBeUndefined();
    }
    expect(
      validateImages('certificateImages', [photo, { ...photo, type: 'application/pdf' }]),
    ).toBe('Tệp fan.jpg không đúng định dạng. Chỉ nhận JPG, PNG, WebP.');
    expect(validateImages('workshopImages', [photo, { ...photo, size: photo.size + 1 }])).toBe(
      'Tệp fan.jpg vượt quá 10 MB.',
    );
  });

  it('checks each accepted image signature and rejects renamed GIFs', () => {
    expect(matchesImageHeader('image/jpeg', Uint8Array.of(255, 216, 255))).toBe(true);
    expect(matchesImageHeader('image/png', Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10))).toBe(
      true,
    );
    expect(matchesImageHeader('image/webp', new TextEncoder().encode('RIFF1234WEBP'))).toBe(true);
    expect(matchesImageHeader('image/jpeg', new TextEncoder().encode('GIF89a'))).toBe(false);
  });
});

describe('server field errors', () => {
  it('associates indexed fields and selects the earliest step regardless of response order', () => {
    const fields = ['certificateImages[2]', 'workshopImages.0', 'phone', 'password', 'unknown'].map(
      (field) => ({ field, code: 'ERR-ADM-01', message: field }),
    );
    const errors = mapServerFields({
      code: 'ERR-ADM-01',
      message: 'Invalid form',
      details: { fields },
    });
    expect(errors).toEqual({
      certificateImages: 'certificateImages[2]',
      workshopImages: 'workshopImages.0',
      phone: 'phone',
      password: 'password',
    });
    expect(firstErrorStep(errors)).toBe(0);
    expect(firstErrorStep({ phone: 'Invalid' })).toBe(1);
    expect(firstErrorStep({ certificateImages: 'Invalid' })).toBe(2);
    expect(firstErrorStep({})).toBe(-1);
  });

  it('maps known field-specific codes even when the server omits details', () => {
    for (const [code, field] of Object.entries({
      'ERR-ADM-02': 'nationalId',
      'ERR-ADM-03': 'nationalId',
      'ERR-ADM-04': 'nationalId',
      'ERR-ADM-05': 'workshopImages',
      'ERR-AUTH-04': 'email',
      'ERR-AUTH-05': 'password',
    }))
      expect(mapServerFields({ code, message: 'Invalid' })).toEqual({ [field]: 'Invalid' });
  });
});
