import { beforeEach, describe, expect, it, vi } from 'vitest';

const { redisSet } = vi.hoisted(() => ({ redisSet: vi.fn() }));

vi.mock('../shared/redis/client', () => ({
  redis: { set: redisSet },
}));

import { JOBS, runJobOnce } from './scheduler';

describe('RFQ expiry schedule', () => {
  beforeEach(() => {
    redisSet.mockReset();
  });

  it('runs every five minutes and uses the four-minute Redis lock', async () => {
    const job = JOBS.find(({ name }) => name === 'expire-rfq');
    expect(job).toBeDefined();
    expect(job?.everyMs).toBe(5 * 60_000);
    redisSet.mockResolvedValue('OK');
    const run = vi.fn();

    await runJobOnce({ name: job!.name, everyMs: job!.everyMs, run });

    expect(redisSet).toHaveBeenCalledWith('lock:job:expire-rfq', '1', 'EX', 240, 'NX');
    expect(run).toHaveBeenCalledOnce();
  });

  it('does not run a second instance when the Redis lock is held', async () => {
    const run = vi.fn();
    redisSet.mockResolvedValue(null);

    await runJobOnce({ name: 'expire-rfq', everyMs: 5 * 60_000, run });

    expect(run).not.toHaveBeenCalled();
  });
});
