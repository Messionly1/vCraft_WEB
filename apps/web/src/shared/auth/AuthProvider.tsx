// Trạng thái đăng nhập toàn app (design §3.2: AuthProvider + state cục bộ, không dùng thư viện state).
// Khởi động: gọi refreshSession để lấy lại phiên từ cookie (F5 không mất phiên).
// TODO(TASK-AUTH-03, Thắng): login(), registerBuyer(), logout() gọi API thật; điều hướng theo vai trò.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  apiFetch,
  refreshSession,
  tokenStore,
  type AuthSession,
  type CurrentUser,
} from '../api/client';

type Status = 'loading' | 'guest' | 'authenticated';

interface AuthContextValue {
  status: Status;
  user: CurrentUser | null;
  /** Gọi sau login / registerBuyer thành công */
  setSession: (session: AuthSession) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    tokenStore.subscribe((s) => {
      setUser(s?.user ?? null);
      setStatus(s ? 'authenticated' : 'guest');
    });
    void refreshSession();
  }, []);

  const setSession = useCallback((session: AuthSession) => tokenStore.set(session), []);

  const logout = useCallback(async () => {
    try {
      await apiFetch<void>('/auth/logout', { method: 'POST' });
    } catch {
      // Lỗi mạng / phiên đã hết: phía client vẫn đăng xuất; refresh token sẽ hết hạn ở máy chủ
    } finally {
      tokenStore.set(null);
    }
  }, []);

  const value = useMemo(
    () => ({ status, user, setSession, logout }),
    [status, user, setSession, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải nằm trong <AuthProvider>');
  return ctx;
}
