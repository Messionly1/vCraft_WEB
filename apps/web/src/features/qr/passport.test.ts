import { describe, expect, it } from 'vitest';
import type { Schemas } from '../../shared/api/client';
import { canonicalLog, groupHex, logFingerprint, passportAt } from './passport';

const STAGES = [
  'Chọn tre / nứa',
  'Chẻ & vót nan',
  'Phơi / sấy nan',
  'Khoan lỗ, xâu chốt, ghép khung',
  'Bồi giấy / vải',
  'Vẽ / in hoa văn',
  'Hoàn thiện',
  'Kiểm phẩm',
  'Thành phẩm',
];

const milestone = (id: string, description = 'Ghi lại công đoạn của lô') =>
  ({
    id,
    stageName: 'Bồi giấy / vải',
    performedDate: '2026-08-10',
    description,
    images: [{ id: 'img-1' }],
    createdAt: '2026-08-10T02:00:00Z',
  }) as unknown as Schemas['Milestone'];

describe('fan passport', () => {
  it('builds the fan in the order of the nine template stages', () => {
    expect(passportAt(STAGES, 1, false).build).toEqual({ ribs: 0.35, rivet: 0, leaf: 0, art: 0 });
    expect(passportAt(STAGES, 3, false)).toEqual({
      build: { ribs: 1, rivet: 0, leaf: 0, art: 0 },
      focus: 'ribs',
    });
    expect(passportAt(STAGES, 4, false).focus).toBe('rivet');
    expect(passportAt(STAGES, 5, false).build).toEqual({ ribs: 1, rivet: 1, leaf: 1, art: 0 });
    expect(passportAt(STAGES, 6, false)).toEqual({
      build: { ribs: 1, rivet: 1, leaf: 1, art: 1 },
      focus: 'art',
    });
  });

  it('never takes a layer back and ends fully built for a completed batch', () => {
    const log = ['Vẽ / in hoa văn', 'Chọn tre / nứa'];
    expect(passportAt(log, 2, false).build.art).toBe(1);
    expect(passportAt(['Bồi giấy / vải'], 1, true).build).toEqual({
      ribs: 1,
      rivet: 1,
      leaf: 1,
      art: 1,
    });
  });

  it('spreads the layers evenly over a log of custom stage names', () => {
    const log = ['Bước một', 'Bước hai', 'Bước ba', 'Bước bốn'];
    expect(passportAt(log, 0, false).build).toEqual({ ribs: 0, rivet: 0, leaf: 0, art: 0 });
    expect(passportAt(log, 2, false).build).toEqual({ ribs: 1, rivet: 1, leaf: 0, art: 0 });
  });

  it('fingerprints every public field of the log', async () => {
    const a = [milestone('m1')];
    expect(canonicalLog('CS-1', a)).toContain('img-1');
    const first = await logFingerprint('CS-1', a);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(await logFingerprint('CS-1', [milestone('m1')])).toBe(first);
    expect(await logFingerprint('CS-1', [milestone('m1', 'Ghi lại công đoạn đã sửa')])).not.toBe(
      first,
    );
    expect(groupHex('0123456789abcdef01')).toBe('01234567 89abcdef 01');
  });
});
