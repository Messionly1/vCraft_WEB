import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  mayHaveSession,
  refreshSession,
  REFRESH_RETRY_DELAYS_MS,
  tokenStore,
  type AuthSession,
} from './client';

const store = new Map<string, string>();
const session = { accessToken: 'at', user: { id: 'u1' } } as unknown as AuthSession;

beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  tokenStore.set(null, false);
});

/** Runs refreshSession with fake timers so the retry back-off does not slow the test. */
async function refreshWithRetries() {
  vi.useFakeTimers();
  const pending = refreshSession();
  await vi.advanceTimersByTimeAsync(REFRESH_RETRY_DELAYS_MS.reduce((a, b) => a + b, 0));
  return pending;
}

function mockRefresh(status: number) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(status === 200 ? JSON.stringify(session) : '{}', { status })),
  );
}

describe('session hint (vc_has_session)', () => {
  it('tries refresh when the hint is unknown, so users logged in before the hint existed stay logged in', () => {
    expect(mayHaveSession()).toBe(true);
  });

  it('skips refresh only after the server said there is no session', async () => {
    mockRefresh(401);
    expect(await refreshSession()).toBeNull();
    expect(mayHaveSession()).toBe(false);

    tokenStore.set(session);
    expect(mayHaveSession()).toBe(true);
  });

  it('marks the session on a successful refresh', async () => {
    store.set('vc_has_session', '0');
    mockRefresh(200);
    expect(await refreshSession()).not.toBeNull();
    expect(mayHaveSession()).toBe(true);
  });

  it('keeps the hint on server or network errors', async () => {
    store.set('vc_has_session', '1');
    mockRefresh(503);
    await refreshWithRetries();
    expect(mayHaveSession()).toBe(true);

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('offline'))),
    );
    await refreshWithRetries();
    expect(mayHaveSession()).toBe(true);
  });
});

describe('refresh on a struggling server', () => {
  it('retries a 5xx and recovers the session without logging the user out', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('{}', { status: 500 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(session), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const changes: (AuthSession | null)[] = [];
    tokenStore.subscribe((s) => changes.push(s));

    expect(await refreshWithRetries()).toEqual(session);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(changes).toEqual([session]);
  });

  it('keeps a signed-in user signed in when every retry fails', async () => {
    tokenStore.set(session);
    const changes: (AuthSession | null)[] = [];
    tokenStore.subscribe((s) => changes.push(s));
    const fetchMock = vi.fn(async () => new Response('{}', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);

    expect(await refreshWithRetries()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1 + REFRESH_RETRY_DELAYS_MS.length);
    expect(changes).toEqual([]);
    expect(tokenStore.get()).toBe('at');
  });

  it('still settles to Guest at start-up when the server stays down', async () => {
    const changes: (AuthSession | null)[] = [];
    tokenStore.subscribe((s) => changes.push(s));
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 503 })),
    );

    expect(await refreshWithRetries()).toBeNull();
    expect(changes).toEqual([null]);
  });

  it('does not retry when the server says the session is gone', async () => {
    tokenStore.set(session);
    const fetchMock = vi.fn(async () => new Response('{}', { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);

    expect(await refreshSession()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(tokenStore.get()).toBeNull();
  });

  it('assumes a session may exist when storage is blocked', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    });
    expect(mayHaveSession()).toBe(true);
    expect(() => tokenStore.set(null)).not.toThrow();
  });
});
