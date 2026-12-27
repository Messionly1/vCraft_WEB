// Mọi lời gọi API của web đi qua đây (design §3.2, NFR-19.2): fetch + JSON + Bearer, tự refresh khi 401.
// Access token chỉ giữ trong bộ nhớ, KHÔNG lưu localStorage (NFR-06.5, ADR-02).
// Hàm gọi API của từng feature nằm ở features/<mod>/api.ts, tên trùng operationId.
import type { components } from './types.gen';

export type Schemas = components['schemas'];
export type AuthSession = Schemas['AuthSession'];
export type CurrentUser = Schemas['CurrentUser'];
type ErrorBody = Schemas['Error'];

export const API_BASE = '/api/v1';

declare global {
  interface Window {
    __vcPrefetch?: Partial<Record<string, Promise<Response>>>;
  }
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: ErrorBody['details'],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let accessToken: string | null = null;
let onSessionChange: ((s: AuthSession | null) => void) | null = null;

// Gợi ý phiên trong localStorage để Guest mở trang không gọi /auth/refresh (401 vô ích trong console).
// '1' = vừa có phiên, '0' = server đã trả lời là không có phiên, không có khóa = chưa biết (thử refresh 1 lần).
// Nhờ "chưa biết" vẫn refresh, người đang đăng nhập từ trước khi có cờ không bị thành Guest.
const SESSION_HINT = 'vc_has_session';

/** false chỉ khi chắc chắn không có phiên; storage bị chặn thì coi như có thể có phiên. */
export function mayHaveSession(): boolean {
  try {
    return localStorage.getItem(SESSION_HINT) !== '0';
  } catch {
    return true;
  }
}

function writeSessionHint(hasSession: boolean) {
  try {
    localStorage.setItem(SESSION_HINT, hasSession ? '1' : '0');
  } catch {
    // Storage bị chặn: bỏ qua, mayHaveSession() trả true nên vẫn refresh như cũ.
  }
}

export const tokenStore = {
  get: () => accessToken,
  /** rememberHint = false khi lỗi mạng: chưa biết phiên còn hay không, giữ nguyên cờ. */
  set: (session: AuthSession | null, rememberHint = true) => {
    accessToken = session?.accessToken ?? null;
    if (rememberHint) writeSessionHint(session !== null);
    onSessionChange?.(session);
  },
  /** AuthProvider đăng ký để biết khi phiên đổi (refresh thất bại → về Guest) */
  subscribe: (fn: (s: AuthSession | null) => void) => {
    onSessionChange = fn;
  },
};

type Query = Record<string, string | number | boolean | undefined | null>;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Query;
  /** Object → JSON; FormData → multipart (uploadMedia, registerArtisan) */
  body?: unknown;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: Query): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  }
  const qs = params.toString();
  return `${API_BASE}${path}${qs ? `?${qs}` : ''}`;
}

async function toApiError(res: Response): Promise<ApiError> {
  try {
    const body = (await res.json()) as ErrorBody;
    return new ApiError(res.status, body.code, body.message, body.details);
  } catch {
    return new ApiError(
      res.status,
      'ERR-SYS-03',
      'Hệ thống đang gặp sự cố. Vui lòng thử lại sau ít phút.',
    );
  }
}

let refreshing: Promise<AuthSession | null> | null = null;

/** Chờ trước mỗi lần thử lại refresh khi server lỗi 5xx hoặc mất mạng (không thử lại khi 401). */
export const REFRESH_RETRY_DELAYS_MS = [250, 1000];

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Một lần gọi /auth/refresh: session, `null` khi server nói không còn phiên, 'unavailable' khi 5xx / mạng. */
async function refreshOnce(): Promise<AuthSession | null | 'unavailable'> {
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'same-origin',
    });
    if (res.status >= 500) return 'unavailable';
    return res.ok ? ((await res.json()) as AuthSession) : null;
  } catch {
    return 'unavailable';
  }
}

/**
 * refreshSession: đổi cookie vc_rt lấy access token mới. Nhiều request 401 cùng lúc chỉ refresh một lần.
 * Chỉ khi server trả lời rõ là hết phiên (4xx) mới về Guest. 5xx / mất mạng (DB quá tải, mạng chập chờn)
 * thì thử lại vài lần; vẫn lỗi mà đang có phiên thì giữ nguyên phiên, chỉ request hiện tại báo lỗi.
 */
export function refreshSession(): Promise<AuthSession | null> {
  refreshing ??= (async () => {
    try {
      let result = await refreshOnce();
      for (const delay of REFRESH_RETRY_DELAYS_MS) {
        if (result !== 'unavailable') break;
        await wait(delay);
        result = await refreshOnce();
      }
      if (result !== 'unavailable') {
        tokenStore.set(result);
        return result;
      }
      // Server lỗi chứ không phải hết phiên: không ghi cờ '0', không đẩy người đang đăng nhập về Guest.
      // Lúc khởi động (chưa có token) vẫn phải chốt trạng thái, nên tạm coi là Guest; F5 sẽ thử lại.
      if (accessToken === null) tokenStore.set(null, false);
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** API path and query of a public page's main data, the same as its loader sends. */
export type PrefetchKey = readonly [path: string, query?: Query];

const prefetchedJson = new Map<string, unknown>();

/**
 * Parse the responses that index.html requested early, so a page can render with its data straight
 * away (peekPrefetched). Called once, before the first render.
 */
export function readPrefetched(): Promise<void> {
  const entries = Object.entries(window.__vcPrefetch ?? {});
  return Promise.all(
    entries.map(async ([url, pending]) => {
      try {
        const res = await pending;
        if (!res?.ok) return;
        const data: unknown = await res.clone().json();
        // apiFetch may have used this response in the meantime.
        if (window.__vcPrefetch?.[url] === pending) prefetchedJson.set(url, data);
      } catch {
        // The page's own request reports the error.
      }
    }),
  ).then(() => undefined);
}

/** Early data for the page's first render, if it is here already. Safe to call while rendering. */
export function peekPrefetched<T>([path, query]: PrefetchKey): T | undefined {
  // Guests only: a signed-in user may see different data.
  if (tokenStore.get() !== null) return undefined;
  return prefetchedJson.get(buildUrl(path, query)) as T | undefined;
}

/** The page has rendered this data: later loads must go to the server. */
export function dropPrefetched([path, query]: PrefetchKey) {
  const url = buildUrl(path, query);
  prefetchedJson.delete(url);
  if (window.__vcPrefetch) delete window.__vcPrefetch[url];
}

const NO_RETRY = ['/auth/login', '/auth/refresh', '/auth/logout', '/auth/register'];

export async function apiFetch<T>(
  path: string,
  opts: RequestOptions = {},
  retried = false,
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (opts.body instanceof FormData) body = opts.body;
  else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }

  const url = buildUrl(path, opts.query);
  const method = opts.method ?? 'GET';
  let prefetched: Response | undefined;
  // Chỉ dùng một lần kết quả tải sớm của khách; phiên đăng nhập có thể thấy dữ liệu khác.
  if (
    method === 'GET' &&
    opts.body === undefined &&
    token === null &&
    typeof window !== 'undefined'
  ) {
    const prefetch = window.__vcPrefetch;
    const pending = prefetch?.[url];
    if (prefetch && pending) {
      delete prefetch[url];
      prefetchedJson.delete(url);
      prefetched = await pending.catch(() => undefined);
    }
  }

  const res =
    prefetched ??
    (await fetch(url, {
      method,
      headers,
      body,
      signal: opts.signal,
      credentials: 'same-origin',
    }));

  if (res.status === 401 && !retried && !NO_RETRY.some((p) => path.startsWith(p))) {
    const session = await refreshSession();
    if (session) return apiFetch<T>(path, opts, true);
  }
  if (!res.ok) throw await toApiError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export async function fetchProtectedBlob(src: string, signal: AbortSignal): Promise<Blob> {
  const url = new URL(src, window.location.origin);
  if (url.origin !== window.location.origin || !url.pathname.startsWith(`${API_BASE}/media/`)) {
    throw new ApiError(403, 'ERR-MEDIA-06', 'Bạn không có quyền xem tệp này.');
  }

  const request = () => {
    const token = tokenStore.get();
    return fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'same-origin',
      redirect: 'error',
      signal,
    });
  };

  let res = await request();
  if (res.status === 401 && (await refreshSession())) {
    signal.throwIfAborted();
    res = await request();
  }
  if (!res.ok) throw await toApiError(res);
  return res.blob();
}
