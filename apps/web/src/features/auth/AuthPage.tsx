import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../shared/auth/AuthProvider';
import { safeReturnTo } from '../../shared/auth/returnTo';
import { homeFor } from '../../shared/auth/workspace';
import {
  submissionError,
  validate,
  type AuthMode,
  type Field,
  type FormError,
} from './formValidation';
import { VillageBanner, VillagePhoto } from './gate/VillageGate';

export function AuthPage({ mode }: { mode: AuthMode }) {
  const { login, registerBuyer, user, status } = useAuth();
  const [params] = useSearchParams();
  const returnTo = safeReturnTo(params.get('returnTo'));
  const search = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : '';
  const registering = mode === 'register';
  const title = registering ? 'Đăng ký tài khoản người mua' : 'Đăng nhập';
  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const [error, setError] = useState<FormError | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (error) {
      const firstInvalid =
        formRef.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]');
      (firstInvalid ?? summaryRef.current)?.focus();
    }
  }, [error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || status !== 'guest') return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');
    const displayName = String(data.get('displayName') ?? '').trim();
    const phone = String(data.get('phone') ?? '').trim();
    const input = { email, password, displayName, ...(phone && { phone }) };
    const invalid = validate(mode, input);
    setError(invalid);
    if (invalid) return;
    setSubmitting(true);
    try {
      if (registering) await registerBuyer(input);
      else await login({ email, password });
    } catch (cause) {
      setError(submissionError(cause));
    } finally {
      setSubmitting(false);
    }
  }

  if (user) return <Navigate to={homeFor(user, returnTo)} replace />;

  function field(name: Field, label: string, type: string, autoComplete: string) {
    const message = error?.fields[name];
    return (
      <div>
        <label htmlFor={name} className="mb-1 block text-sm font-medium">
          {label}
        </label>
        <input
          id={name}
          name={name}
          type={type}
          autoComplete={autoComplete}
          required={name !== 'phone'}
          aria-invalid={Boolean(message)}
          aria-describedby={message ? `${name}-error` : undefined}
          className={`min-h-touch w-full rounded-control border bg-paper-light px-3 py-2 ${message ? 'border-accent' : 'border-paper-edge hover:border-brand-light'}`}
        />
        {message && (
          <p id={`${name}-error`} className="mt-1 text-sm text-accent">
            {message}
          </p>
        )}
      </div>
    );
  }

  return (
    <section className="mx-auto grid w-full max-w-page md:min-h-[36rem] md:grid-cols-2 md:gap-10 md:px-6 md:py-10">
      <VillagePhoto />
      <div className="mx-auto w-full max-w-md px-4 py-8 md:self-center md:px-0">
        <VillageBanner />
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent-dark">
          vCraft · Làng quạt Chàng Sơn
        </p>
        <h1 className="mb-6 mt-2 font-display text-3xl font-bold text-brand-dark">{title}</h1>
        <form ref={formRef} onSubmit={submit} noValidate className="space-y-4">
          {error && (
            <p role="alert" ref={summaryRef} tabIndex={-1} className="text-accent">
              {error.message}
            </p>
          )}
          {field('email', 'Email', 'email', 'email')}
          {field(
            'password',
            'Mật khẩu',
            'password',
            registering ? 'new-password' : 'current-password',
          )}
          {registering && (
            <>
              {field('displayName', 'Tên hiển thị', 'text', 'nickname')}
              {field('phone', 'Số điện thoại (không bắt buộc)', 'tel', 'tel-national')}
            </>
          )}
          <button
            type="submit"
            disabled={submitting || status === 'loading'}
            className="min-h-touch w-full rounded-control bg-brand px-4 py-2 font-semibold text-paper shadow-card transition-colors hover:bg-brand-dark disabled:opacity-60"
          >
            {submitting ? 'Đang gửi…' : registering ? 'Đăng ký' : 'Đăng nhập'}
          </button>
        </form>
        <nav aria-label="Tài khoản" className="mt-6 text-sm text-brand-dark">
          {registering ? (
            <Link
              className="inline-flex min-h-touch items-center underline hover:text-accent-dark"
              to={`/dang-nhap${search}`}
            >
              Đã có tài khoản? Đăng nhập
            </Link>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                className="group flex min-h-24 items-start gap-3 rounded-card border border-paper-edge bg-paper-light p-3 no-underline transition-colors hover:border-brand hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
                to={`/dang-ky${search}`}
              >
                <span
                  aria-hidden="true"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-100 text-xl text-brand-dark"
                >
                  ◈
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold group-hover:text-brand-dark">
                    Đăng ký người mua
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-ink-muted">
                    Tạo yêu cầu mua sỉ và nhận báo giá.
                  </span>
                </span>
              </Link>
              <Link
                className="group flex min-h-24 items-start gap-3 rounded-card border border-paper-edge bg-paper-light p-3 no-underline transition-colors hover:border-brand hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
                to={`/dang-ky/nghe-nhan${search}`}
              >
                <span
                  aria-hidden="true"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent/10 text-xl text-accent-dark"
                >
                  ✦
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold group-hover:text-brand-dark">
                    Đăng ký nghệ nhân
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-ink-muted">
                    Giới thiệu xưởng và gửi báo giá cho yêu cầu.
                  </span>
                </span>
              </Link>
            </div>
          )}
        </nav>
      </div>
    </section>
  );
}
