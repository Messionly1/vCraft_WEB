import { describe, expect, it, vi } from 'vitest';
import { redis } from '../../shared/redis/client';
import { checkLoginLock, loginKeys } from './auth.lockout';

vi.mock('../../shared/redis/client', () => ({ redis: { pttl: vi.fn() } }));

const keys = loginKeys('buyer@example.test', '192.0.2.1');
const pttl = vi.mocked(redis.pttl);

describe('checkLoginLock', () => {
  it('rounds each remaining second up to the displayed minute', async () => {
    for (let minute = 1; minute <= 15; minute++) {
      for (let second = (minute - 1) * 60 + 1; second <= minute * 60; second++) {
        pttl.mockResolvedValueOnce(second * 1000).mockResolvedValueOnce(-2);
        await expect(checkLoginLock(keys)).rejects.toMatchObject({
          message: expect.stringContaining(`sau ${minute} phút`),
          details: { retryAfterSeconds: second },
        });
      }
    }
  });

  it('reports the longer of two locks', async () => {
    pttl.mockResolvedValueOnce(1000).mockResolvedValueOnce(60001);
    await expect(checkLoginLock(keys)).rejects.toMatchObject({
      message: expect.stringContaining('sau 2 phút'),
      details: { retryAfterSeconds: 61 },
    });
  });

  it('allows the credential check when Redis is unavailable', async () => {
    pttl.mockRejectedValueOnce(new Error('Connection closed')).mockResolvedValueOnce(-2);
    await expect(checkLoginLock(keys)).resolves.toBeUndefined();
  });
});
