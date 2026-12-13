// Bảng "Đổi vai" cho buổi demo vấn đáp: một chạm (hoặc Alt+1 … Alt+7) để đăng xuất và đăng nhập lại
// bằng tài khoản seed, rồi mở lại đúng trang đang xem, để người chấm thấy cùng một màn hình dưới
// góc nhìn của từng vai (lớp người xem V1 … V8, SRS §6.2). Chỉ có khi build với VITE_DEMO_PASSWORD;
// bản thật không có mã này (main.tsx chỉ nạp lười khi biến được đặt).
import { useCallback, useEffect, useState } from 'react';
import * as authApi from '../../features/auth/api';
import { useAuth } from '../auth/AuthProvider';
import { cn } from '../ui/cn';
import { errorMessage } from '../ui/ErrorBanner';
import {
  accountForKey,
  isTypingTarget,
  usableAccounts,
  type DemoAccount,
  type DemoPasswords,
} from './demoAccounts';

const OPEN_KEY = 'vc-demo-switcher-open';

function readOpen(): boolean {
  try {
    return sessionStorage.getItem(OPEN_KEY) === '1';
  } catch {
    return false;
  }
}

export default function DemoSwitcher({ passwords }: { passwords: DemoPasswords }) {
  const { user, status, login } = useAuth();
  const [open, setOpen] = useState(readOpen);
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const accounts = usableAccounts(passwords);
  const currentKey = user
    ? accounts.find(({ email }) => email === user.email)?.key
    : status === 'guest'
      ? 'guest'
      : undefined;

  const toggle = () =>
    setOpen((value) => {
      try {
        sessionStorage.setItem(OPEN_KEY, value ? '0' : '1');
      } catch {
        /* ignore */
      }
      return !value;
    });

  const switchTo = useCallback(
    async (account: DemoAccount) => {
      if (busy) return;
      setBusy(account.key);
      setError(undefined);
      try {
        // Revoke the current session without AuthProvider.logout(), which would leave this page.
        if (user) await authApi.logout().catch(() => undefined);
        if (account.email) {
          await login({
            email: account.email,
            password: (account.admin ? passwords.admin : passwords.member) ?? '',
          });
        }
        // Same page, new viewer: every page reads again with the new session. The panel folds away
        // so the page is unobstructed for the audience.
        try {
          sessionStorage.setItem(OPEN_KEY, '0');
        } catch {
          /* ignore */
        }
        window.location.reload();
      } catch (cause) {
        setError(errorMessage(cause));
        setBusy(undefined);
      }
    },
    [busy, login, passwords, user],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      const account = accountForKey(event, accounts);
      if (!account) return;
      event.preventDefault();
      void switchTo(account);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [accounts, switchTo]);

  return (
    <aside
      aria-label="Đổi vai khi demo"
      className="fixed left-0 top-1/2 z-[60] max-w-[calc(100vw-1.5rem)] -translate-y-1/2 text-sm print:hidden"
    >
      {open ? (
        <div className="ml-3 w-72 max-w-full rounded-card border border-paper-edge bg-paper-light/95 p-3 shadow-raised backdrop-blur">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-display font-bold text-ink">Đổi vai · demo</p>
            <button
              type="button"
              className="min-h-touch min-w-touch rounded-control text-ink-muted hover:text-ink"
              onClick={toggle}
              aria-label="Thu gọn bảng đổi vai"
            >
              ✕
            </button>
          </div>
          <ul className="grid gap-1">
            {accounts.map((account, index) => {
              const active = account.key === currentKey;
              return (
                <li key={account.key}>
                  <button
                    type="button"
                    disabled={Boolean(busy) || active}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => void switchTo(account)}
                    className={cn(
                      'flex min-h-touch w-full items-center justify-between gap-2 rounded-control border px-3 py-1.5 text-left',
                      active
                        ? 'border-accent bg-accent/10'
                        : 'border-transparent hover:border-paper-edge hover:bg-paper',
                      busy && busy !== account.key && 'opacity-60',
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold text-ink">{account.label}</span>
                      <span className="block truncate text-xs text-ink-muted">
                        {busy === account.key ? 'Đang chuyển…' : account.note}
                      </span>
                    </span>
                    <kbd className="shrink-0 rounded border border-paper-edge px-1.5 text-[0.65rem] text-ink-muted">
                      Alt+{index + 1}
                    </kbd>
                  </button>
                </li>
              );
            })}
          </ul>
          {error && (
            <p role="alert" className="mt-2 text-xs text-danger">
              {error}
            </p>
          )}
          <p className="mt-2 text-xs text-ink-muted">Ở lại trang đang xem, chỉ đổi người xem.</p>
        </div>
      ) : (
        <button
          type="button"
          onClick={toggle}
          aria-label="Mở bảng đổi vai"
          className="inline-flex min-w-touch items-center gap-2 rounded-r-control border border-l-0 border-paper-edge bg-paper-light/95 px-2 py-3 text-xs font-semibold text-ink shadow-raised backdrop-blur [writing-mode:vertical-rl]"
        >
          <span aria-hidden="true" className="vc-live-dot" />
          Đổi vai{currentKey ? ` · ${accounts.find(({ key }) => key === currentKey)?.label}` : ''}
        </button>
      )}
    </aside>
  );
}
