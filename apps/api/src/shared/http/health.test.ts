import { describe, expect, it, vi } from 'vitest';
import { probe } from './health.routes';

const after = <T>(ms: number, value: T, fail = false) =>
  new Promise<T>((resolve, reject) =>
    setTimeout(() => (fail ? reject(new Error('x')) : resolve(value)), ms),
  );

describe('health probe', () => {
  it('waits for a slow first call (connection reopening) instead of reporting down', async () => {
    const fn = vi.fn(() => after(300, 1));
    await expect(probe(fn, 1000, 10)).resolves.toBe(true);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('retries once when the first call fails fast', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error('connection closed'))
      .mockResolvedValueOnce(1);
    await expect(probe(fn, 1000, 10)).resolves.toBe(true);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('reports down when both calls fail', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('down'));
    await expect(probe(fn, 1000, 10)).resolves.toBe(false);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('reports down when the service hangs past the budget', async () => {
    const started = Date.now();
    await expect(probe(() => new Promise(() => {}), 150, 10)).resolves.toBe(false);
    expect(Date.now() - started).toBeLessThan(1000);
  });

  it('does not retry past the budget', async () => {
    const fn = vi.fn(() => after(100, 1, true));
    await expect(probe(fn, 150, 10)).resolves.toBe(false);
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
