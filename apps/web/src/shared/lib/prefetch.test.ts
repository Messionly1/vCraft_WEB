import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearPrefetch, take, warm } from './prefetch';

describe('prefetch cache', () => {
  afterEach(() => {
    clearPrefetch();
    vi.useRealTimers();
  });

  it('hands a warmed result to the page that takes it', async () => {
    const load = vi.fn(() => Promise.resolve('product'));
    warm('product:1', load);
    warm('product:1', load);
    const fallback = vi.fn(() => Promise.resolve('fresh'));
    await expect(take('product:1', fallback)).resolves.toBe('product');
    expect(load).toHaveBeenCalledTimes(1);
    expect(fallback).not.toHaveBeenCalled();
  });

  it('loads afresh once the warmed result is stale', async () => {
    vi.useFakeTimers();
    warm('product:2', () => Promise.resolve('old'));
    vi.advanceTimersByTime(11_000);
    await expect(take('product:2', () => Promise.resolve('fresh'))).resolves.toBe('fresh');
  });

  it('forgets a failed prefetch', async () => {
    warm('product:3', () => Promise.reject(new Error('offline')));
    await Promise.resolve();
    await Promise.resolve();
    await expect(take('product:3', () => Promise.resolve('fresh'))).resolves.toBe('fresh');
  });
});
