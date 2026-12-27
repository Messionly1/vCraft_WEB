// @vitest-environment node
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { homeRoutes } from '../../features/home/routes';
import { prodRoutes } from '../../features/prod/routes';
import { qrRoutes } from '../../features/qr/routes';
import { rfqRoutes } from '../../features/rfq/routes';
import { showRoutes } from '../../features/show/routes';
import { useShowroomLoad } from '../../features/show/useShowroomLoad';
import {
  ApiError,
  apiFetch,
  dropPrefetched,
  peekPrefetched,
  readPrefetched,
  tokenStore,
  type AuthSession,
  type PrefetchKey,
} from './client';
import { useLoad } from './useLoad';

vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('./useLoad', () => ({
  useLoad: vi.fn(() => ({ resource: { status: 'loading' }, reload: vi.fn() })),
}));
vi.mock('../../features/show/useShowroomLoad', () => ({
  useShowroomLoad: vi.fn(() => ({ result: undefined, retry: vi.fn() })),
}));

const html = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8');
const inlineScript = html.match(/<script id="vc-prefetch">([\s\S]*?)<\/script>/)?.[1];
if (inlineScript === undefined) throw new Error('Missing vc-prefetch script');

const handler = createStaticHandler([
  ...homeRoutes,
  ...showRoutes,
  ...prodRoutes,
  ...qrRoutes,
  ...rfqRoutes,
]);
const url = '/api/v1/trace/CS-ABCDE-FGHIJ';

function runPrefetch(
  pathname: string,
  search = '',
  getItem = (_key: string): string | null => null,
) {
  const promise = Promise.resolve(new Response('{}'));
  const fetch = vi.fn(() => promise);
  const window: Pick<Window, '__vcPrefetch'> = {};
  runInNewContext(inlineScript!, {
    location: { pathname, search },
    localStorage: { getItem },
    fetch,
    window,
  });
  return { fetch, promise, window };
}

function stubPrefetch(promise: Promise<Response>) {
  const entries = { [url]: promise };
  vi.stubGlobal('window', { __vcPrefetch: entries });
  return entries;
}

const networkFetch = vi.fn<(url: string, options: RequestInit) => Promise<Response>>();

beforeEach(() => {
  networkFetch.mockReset().mockImplementation(async () => Response.json({ source: 'network' }));
  vi.stubGlobal('fetch', networkFetch);
  vi.mocked(useLoad).mockClear();
  vi.mocked(useShowroomLoad).mockClear();
});

afterEach(() => {
  tokenStore.set(null, false);
  vi.unstubAllGlobals();
});

describe('inline public page prefetch', () => {
  it.each([
    { pathname: '/', hook: useLoad, loaderIndex: 0 },
    { pathname: '/showroom', hook: useShowroomLoad, loaderIndex: 1 },
    { pathname: '/san-pham', hook: useLoad, loaderIndex: 0 },
    { pathname: '/showroom/Qu%E1%BA%A1t%2FTu%E1%BA%A5n', hook: useShowroomLoad, loaderIndex: 0 },
    { pathname: '/lo/cs-abcde-fghij%20', hook: useLoad, loaderIndex: 0 },
    { pathname: '/san-yeu-cau', hook: useLoad, loaderIndex: 0 },
  ])('requests the same URL as the page at $pathname', async ({ pathname, hook, loaderIndex }) => {
    const prefetch = runPrefetch(pathname);
    const context = await handler.query(new Request(`http://localhost${pathname}`));
    if (context instanceof Response) throw new Error(`Unexpected response for ${pathname}`);
    renderToStaticMarkup(
      createElement(StaticRouterProvider, {
        router: createStaticRouter(handler.dataRoutes, context),
        context,
        hydrate: false,
      }),
    );

    // Server rendering captures the page's loader without running its effect.
    const [load, options] = vi.mocked(hook).mock.calls[loaderIndex]!;
    await load(new AbortController().signal);
    const [requestedUrl] = networkFetch.mock.calls[0]!;

    expect(prefetch.fetch).toHaveBeenCalledTimes(1);
    expect(prefetch.fetch).toHaveBeenCalledWith(requestedUrl, {
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
    });
    expect(prefetch.window.__vcPrefetch).toEqual({ [requestedUrl]: prefetch.promise });

    // The page's first render looks the same response up by path and query.
    const key = (Array.isArray(options)
      ? options
      : (options as { prefetched: PrefetchKey }).prefetched) as unknown as PrefetchKey;
    vi.stubGlobal('window', prefetch.window);
    await readPrefetched();
    expect(peekPrefetched(key)).toEqual({});
    dropPrefetched(key);
  });

  it.each([
    '/xuong/showroom',
    '/me/products',
    '/san-pham/product',
    '/showroom/slug/nested',
    '/san-yeu-cau/request-id',
  ])('skips %s', (pathname) => {
    const prefetch = runPrefetch(pathname);
    expect(prefetch.fetch).not.toHaveBeenCalled();
    expect(prefetch.window.__vcPrefetch).toBeUndefined();
  });

  it('skips a URL with a query string', () => {
    expect(runPrefetch('/san-pham', '?page=1').fetch).not.toHaveBeenCalled();
  });

  it('skips a browser with a session hint', () => {
    const getItem = vi.fn(() => '1');
    expect(runPrefetch('/', '', getItem).fetch).not.toHaveBeenCalled();
    expect(getItem).toHaveBeenCalledWith('vc_has_session');
  });

  it('skips prefetch when storage throws', () => {
    const prefetch = runPrefetch('/', '', () => {
      throw new Error('Storage is blocked');
    });
    expect(prefetch.fetch).not.toHaveBeenCalled();
  });
});

describe('early data for the first render', () => {
  const key: PrefetchKey = ['/trace/CS-ABCDE-FGHIJ'];

  it('is there until the page has rendered it, then loads go to the server', async () => {
    const entries = stubPrefetch(Promise.resolve(Response.json({ source: 'prefetch' })));
    await readPrefetched();

    expect(peekPrefetched(key)).toEqual({ source: 'prefetch' });
    expect(peekPrefetched(key)).toEqual({ source: 'prefetch' });
    dropPrefetched(key);

    expect(peekPrefetched(key)).toBeUndefined();
    expect(entries).toEqual({});
    await expect(apiFetch(key[0])).resolves.toEqual({ source: 'network' });
  });

  it('is gone once apiFetch has used the response', async () => {
    stubPrefetch(Promise.resolve(Response.json({ source: 'prefetch' })));
    await readPrefetched();

    await expect(apiFetch(key[0])).resolves.toEqual({ source: 'prefetch' });
    expect(peekPrefetched(key)).toBeUndefined();
  });

  it('is not offered when apiFetch used the response while it was being read', async () => {
    stubPrefetch(Promise.resolve(Response.json({ source: 'prefetch' })));
    const reading = readPrefetched();
    const fetched = apiFetch(key[0]);

    await expect(fetched).resolves.toEqual({ source: 'prefetch' });
    await reading;
    expect(peekPrefetched(key)).toBeUndefined();
  });

  it('is hidden from a signed-in user', async () => {
    stubPrefetch(Promise.resolve(Response.json({ source: 'prefetch' })));
    await readPrefetched();
    tokenStore.set({ accessToken: 'at' } as AuthSession, false);

    expect(peekPrefetched(key)).toBeUndefined();
    dropPrefetched(key);
  });

  it.each([
    ['an error response', () => Promise.resolve(Response.json({}, { status: 404 }))],
    ['a failed request', () => Promise.reject(new TypeError('Network error'))],
    ['a body that is not JSON', () => Promise.resolve(new Response('<html>'))],
  ])('skips %s', async (_name, respond) => {
    stubPrefetch(respond());
    await expect(readPrefetched()).resolves.toBeUndefined();
    expect(peekPrefetched(key)).toBeUndefined();
  });
});

describe('apiFetch prefetch reuse', () => {
  const path = '/trace/CS-ABCDE-FGHIJ';

  it('consumes a matching response once, even for concurrent calls', async () => {
    const entries = stubPrefetch(Promise.resolve(Response.json({ source: 'prefetch' })));
    const first = apiFetch(path);
    const second = apiFetch(path);

    await expect(first).resolves.toEqual({ source: 'prefetch' });
    await expect(second).resolves.toEqual({ source: 'network' });
    expect(entries).toEqual({});
    expect(networkFetch).toHaveBeenCalledTimes(1);
  });

  it('ignores a prefetch when a token is present', async () => {
    const promise = Promise.resolve(Response.json({ source: 'prefetch' }));
    const entries = stubPrefetch(promise);
    tokenStore.set({ accessToken: 'at' } as AuthSession, false);

    await expect(apiFetch(path)).resolves.toEqual({ source: 'network' });
    expect(entries[url]).toBe(promise);
    expect(networkFetch).toHaveBeenCalledWith(
      url,
      expect.objectContaining({
        headers: { Accept: 'application/json', Authorization: 'Bearer at' },
      }),
    );
  });

  it.each([
    { name: 'a different URL', opts: { query: { page: 1 } } },
    { name: 'a non-GET method', opts: { method: 'POST' as const } },
    { name: 'a GET with a body', opts: { body: {} } },
  ])('ignores a prefetch for $name', async ({ opts }) => {
    const promise = Promise.resolve(Response.json({ source: 'prefetch' }));
    const entries = stubPrefetch(promise);

    await expect(apiFetch(path, opts)).resolves.toEqual({ source: 'network' });
    expect(entries[url]).toBe(promise);
    expect(networkFetch).toHaveBeenCalledTimes(1);
  });

  it('falls back to fetch if the prefetch rejects', async () => {
    const entries = stubPrefetch(Promise.reject(new TypeError('Network error')));

    await expect(apiFetch(path)).resolves.toEqual({ source: 'network' });
    expect(entries).toEqual({});
    expect(networkFetch).toHaveBeenCalledTimes(1);
  });

  it('converts a prefetched 404 to ApiError with the server code', async () => {
    stubPrefetch(
      Promise.resolve(
        Response.json({ code: 'ERR-QR-01', message: 'Batch not found' }, { status: 404 }),
      ),
    );

    const request = apiFetch(path);
    await expect(request).rejects.toBeInstanceOf(ApiError);
    await expect(request).rejects.toMatchObject({
      status: 404,
      code: 'ERR-QR-01',
      message: 'Batch not found',
    });
    expect(networkFetch).not.toHaveBeenCalled();
  });
});
