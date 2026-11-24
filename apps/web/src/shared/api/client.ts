// Mọi lời gọi API của web đi qua đây (design §3.2, NFR-19.2): fetch + JSON + Bearer, tự refresh khi 401.
// Access token chỉ giữ trong bộ nhớ, KHÔNG lưu localStorage (NFR-06.5, ADR-02).
// Hàm gọi API của từng feature nằm ở features/<mod>/api.ts, tên trùng operationId.
import type { components } from './types.gen';

export type Schemas = components['schemas'];
export type AuthSession = Schemas['AuthSession'];
export type CurrentUser = Schemas['CurrentUser'];
type ErrorBody = Schemas['Error'];

export const API_BASE = '/api/v1';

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

// Cờ "từng có phiên" để Guest mở trang không gọi /auth/refresh (401 vô ích trong console).
// Chỉ là gợi ý: mất cờ thì người dùng vẫn được refresh khi gặp 401 ở apiFetch.
const SESSION_HINT = 'vc_has_session';

export function hasSessionHint(): boolean {
  try {
    return localStorage.getItem(SESSION_HINT) === '1';
  } catch {
    return true;
  }
}

function setSessionHint(on: boolean) {
  try {
    if (on) localStorage.setItem(SESSION_HINT, '1');
    else localStorage.removeItem(SESSION_HINT);
  } catch {
    // Trình duyệt chặn storage: bỏ qua, AuthProvider coi như có thể có phiên.
  }
}

export const tokenStore = {
  get: () => accessToken,
  set: (session: AuthSession | null) => {
    accessToken = session?.accessToken ?? null;
    setSessionHint(session !== null);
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

/** refreshSession: đổi cookie vc_rt lấy access token mới. Nhiều request 401 cùng lúc chỉ refresh một lần. */
export function refreshSession(): Promise<AuthSession | null> {
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'same-origin',
      });
      const session = res.ok ? ((await res.json()) as AuthSession) : null;
      tokenStore.set(session);
      return session;
    } catch {
      tokenStore.set(null);
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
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

  const res = await fetch(buildUrl(path, opts.query), {
    method: opts.method ?? 'GET',
    headers,
    body,
    signal: opts.signal,
    credentials: 'same-origin',
  });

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
