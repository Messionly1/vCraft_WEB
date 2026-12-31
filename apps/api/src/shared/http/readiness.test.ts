import { afterEach, describe, expect, it, vi } from 'vitest';
import { readinessFailure } from './readiness';

const url = 'http://localhost/api/v1/health';

afterEach(() => vi.unstubAllGlobals());

describe('deployment readiness', () => {
  it.each([
    [{ status: 'ok', db: true, redis: true }, undefined],
    [{ status: 'degraded', db: false, redis: true }, 'Not ready (PostgreSQL: down, Redis: up)'],
    [{ status: 'degraded', db: true, redis: false }, 'Not ready (PostgreSQL: up, Redis: down)'],
    [{ status: 'ok', db: true, redis: 'true' }, 'Invalid health response'],
    [{ status: 'ok' }, 'Invalid health response'],
    [{ status: 'ok', db: false, redis: false }, 'Not ready (PostgreSQL: down, Redis: down)'],
  ])('evaluates a 200 response with body %j', async (body, expected) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(body)));
    await expect(readinessFailure(url)).resolves.toBe(expected);
  });

  it('rejects a non-success HTTP status', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
    await expect(readinessFailure(url)).resolves.toBe('Health endpoint returned HTTP 429');
  });

  it('rejects non-JSON without printing the payload', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>')));
    await expect(readinessFailure(url)).resolves.toBe('Invalid health response');
  });

  it('keeps connection errors out of the diagnostic', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('internal credentials')));
    await expect(readinessFailure(url)).resolves.toBe('Health endpoint unavailable');
  });

  it('aborts an HTTP request that hangs', async () => {
    vi.stubGlobal(
      'fetch',
      (_: string, { signal }: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        }),
    );
    await expect(readinessFailure(url, 15)).resolves.toBe('Health request timed out');
  });
});
