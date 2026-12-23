import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mayHaveSession, refreshSession, tokenStore, type AuthSession } from './client';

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
});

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
    await refreshSession();
    expect(mayHaveSession()).toBe(true);

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('offline'))),
    );
    await refreshSession();
    expect(mayHaveSession()).toBe(true);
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
