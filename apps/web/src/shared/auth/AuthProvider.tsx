// Trạng thái đăng nhập toàn app (design §3.2: AuthProvider + state cục bộ, không dùng thư viện state).
// Khởi động: nếu trình duyệt từng có phiên thì gọi refreshSession để lấy lại phiên từ cookie (F5 không mất phiên).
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
  hasSessionHint,
  refreshSession,
  tokenStore,
  type AuthSession,
  type CurrentUser,
  type Schemas,
} from '../api/client';
import * as authApi from '../../features/auth/api';

type Status = 'loading' | 'guest' | 'authenticated';

interface AuthContextValue {
  status: Status;
  user: CurrentUser | null;
  /** Gọi sau login / registerBuyer thành công */
  setSession: (session: AuthSession) => void;
  /** Gọi sau updateMe / changePassword: cập nhật hồ sơ, giữ access token hiện tại */
  updateUser: (user: CurrentUser) => void;
  login: (input: Schemas['LoginInput']) => Promise<void>;
  registerBuyer: (input: Schemas['RegisterBuyerInput']) => Promise<void>;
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
    // Chưa từng đăng nhập trên trình duyệt này: là Guest ngay, không gọi refresh.
    if (hasSessionHint()) void refreshSession();
    else tokenStore.set(null);
  }, []);

  const setSession = useCallback((session: AuthSession) => tokenStore.set(session), []);

  const updateUser = useCallback((next: CurrentUser) => setUser(next), []);

  const login = useCallback(
    async (input: Schemas['LoginInput']) => {
      setSession(await authApi.login(input));
    },
    [setSession],
  );

  const registerBuyer = useCallback(
    async (input: Schemas['RegisterBuyerInput']) => {
      setSession(await authApi.registerBuyer(input));
    },
    [setSession],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Even an expired or unreachable session must be cleared locally.
    } finally {
      tokenStore.set(null);
      window.location.replace('/');
    }
  }, []);

  const value = useMemo(
    () => ({ status, user, setSession, updateUser, login, registerBuyer, logout }),
    [status, user, setSession, updateUser, login, registerBuyer, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải nằm trong <AuthProvider>');
  return ctx;
}
