import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../shared/auth/AuthProvider';
import { safeReturnTo } from '../../shared/auth/returnTo';
import { homeFor } from '../../shared/auth/workspace';
import { submissionError, validate, type AuthMode, type Field, type FormError } from './formValidation';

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
      const firstInvalid = formRef.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]');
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
        <label htmlFor={name} className="mb-1 block text-sm font-medium">{label}</label>
        <input
          id={name} name={name} type={type} autoComplete={autoComplete} required={name !== 'phone'}
          aria-invalid={Boolean(message)} aria-describedby={message ? `${name}-error` : undefined}
          className={`min-h-touch w-full rounded-md border bg-paper px-3 py-2 focus:outline-brand ${message ? 'border-accent' : 'border-brand-light'}`}
        />
        {message && <p id={`${name}-error`} className="mt-1 text-sm text-accent">{message}</p>}
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-md px-4 py-10">
      <h1 className="mb-6 font-display text-2xl font-bold text-brand-dark">{title}</h1>
      <form ref={formRef} onSubmit={submit} noValidate className="space-y-4">
        {error && <p role="alert" ref={summaryRef} tabIndex={-1} className="text-accent">{error.message}</p>}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Mật khẩu', 'password', registering ? 'new-password' : 'current-password')}
        {registering && <>
          {field('displayName', 'Tên hiển thị', 'text', 'nickname')}
          {field('phone', 'Số điện thoại (không bắt buộc)', 'tel', 'tel-national')}
        </>}
        <button
          type="submit" disabled={submitting || status === 'loading'}
          className="min-h-touch w-full rounded-md bg-brand px-4 py-2 font-semibold text-paper hover:bg-brand-dark disabled:opacity-60"
        >
          {submitting ? 'Đang gửi…' : registering ? 'Đăng ký' : 'Đăng nhập'}
        </button>
      </form>
      <nav aria-label="Tài khoản" className="mt-6 flex flex-col items-start gap-1 text-sm text-brand-dark underline">
        {registering ? (
          <Link className="inline-flex min-h-touch items-center" to={`/dang-nhap${search}`}>Đã có tài khoản? Đăng nhập</Link>
        ) : (
          <>
            <Link className="inline-flex min-h-touch items-center" to={`/dang-ky${search}`}>Đăng ký tài khoản người mua</Link>
            <Link className="inline-flex min-h-touch items-center" to={`/dang-ky/nghe-nhan${search}`}>Đăng ký tài khoản nghệ nhân</Link>
          </>
        )}
      </nav>
    </section>
  );
}
