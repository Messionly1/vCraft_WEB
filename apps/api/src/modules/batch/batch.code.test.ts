import { afterEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env';
import { batchPublicUrl, generateBatchCode } from './batch.code';

const { draw } = vi.hoisted(() => ({ draw: vi.fn<(max: number) => number>() }));
vi.mock('node:crypto', () => ({ randomInt: draw }));

const originalBaseUrl = env.PUBLIC_BASE_URL;
const alphabet = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

afterEach(() => {
  env.PUBLIC_BASE_URL = originalBaseUrl;
  vi.resetAllMocks();
});

describe('batch QR code', () => {
  it('draws ten independent characters from the 31-character alphabet', () => {
    const indices = Array.from({ length: 40 }, (_, index) => index % alphabet.length);
    for (const index of indices) draw.mockReturnValueOnce(index);
    const codes = Array.from({ length: 4 }, generateBatchCode);
    const characters = codes.map((code) => code.slice(3).replace('-', '')).join('');

    for (const code of codes) expect(code).toMatch(/^CS-[2-9A-HJKMNP-Z]{5}-[2-9A-HJKMNP-Z]{5}$/);
    expect(characters).toBe(alphabet + alphabet.slice(0, 9));
    expect(draw.mock.calls).toEqual(Array.from({ length: 40 }, () => [31]));
  });

  it.each(['https://vcraft.example.vn', 'https://vcraft.example.vn///'])(
    'builds a URL with a single slash after %s',
    (url) => {
      env.PUBLIC_BASE_URL = url;
      expect(batchPublicUrl('CS-7K3MX-Q9RTD')).toBe('https://vcraft.example.vn/lo/CS-7K3MX-Q9RTD');
    },
  );
});
