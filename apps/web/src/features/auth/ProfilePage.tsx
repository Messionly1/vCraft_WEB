// SCR-16 Hồ sơ cá nhân (TASK-AUTH-04): sửa tên / số điện thoại (FR-AUTH-07), đổi mật khẩu (FR-AUTH-08).
// Tài khoản còn cờ "phải đổi mật khẩu" chỉ thấy form đổi mật khẩu (các chức năng khác bị ERR-AUTH-10).
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError, type CurrentUser } from '../../shared/api/client';
import { fieldErrors } from '../../shared/api/formErrors';
import { useAuth } from '../../shared/auth/AuthProvider';
import { homeFor } from '../../shared/auth/workspace';
import { accountInitial } from '../../shared/layout/accountNavigation';
import {
  Button,
  Card,
  CardBody,
  ErrorBanner,
  FormField,
  Input,
  PageHeader,
  useToast,
} from '../../shared/ui';
import * as authApi from './api';
import {
  validatePassword,
  validateProfile,
  type PasswordErrors,
  type ProfileErrors,
} from './profileValidation';

const ROLE_LABEL: Record<CurrentUser['role'], string> = {
  BUYER: 'Người mua sỉ',
  ARTISAN: 'Nghệ nhân',
  ADMIN: 'Quản trị viên',
};

function ProfileForm({ user }: { user: CurrentUser }) {
  const { updateUser } = useAuth();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [failure, setFailure] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function submit(event: FormEvent) {
    event.preventDefault();
    const input = { displayName: displayName.trim(), ...(phone.trim() && { phone: phone.trim() }) };
    const invalid = validateProfile(input, user.role);
    setErrors(invalid);
    setSaved(false);
    setFailure(null);
    if (Object.keys(invalid).length || busy) return;
    setBusy(true);
    try {
      updateUser(await authApi.updateMe(input));
      setSaved(true);
      toast.success('Đã lưu thông tin tài khoản');
    } catch (error) {
      setErrors(fieldErrors(error));
      setFailure(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card as="section" aria-labelledby="profile-title">
      <CardBody>
        <h2 id="profile-title" className="mb-4 font-display text-xl font-semibold text-brand-dark">
          Thông tin tài khoản
        </h2>
        <form onSubmit={submit} noValidate className="grid gap-4">
          {failure !== null && <ErrorBanner error={failure} />}
          {saved && (
            <p role="status" className="text-success">
              Đã lưu thông tin.
            </p>
          )}
          <FormField label="Tên hiển thị" required error={errors.displayName} hint="2–60 ký tự">
            <Input
              value={displayName}
              autoComplete="nickname"
              maxLength={60}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </FormField>
          <FormField
            label="Số điện thoại"
            required={user.role === 'ARTISAN'}
            error={errors.phone}
            hint="10 chữ số, bắt đầu bằng 0"
          >
            <Input
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </FormField>
          <div>
            <Button type="submit" loading={busy}>
              Lưu thông tin
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

function PasswordForm({ user }: { user: CurrentUser }) {
  const { updateUser } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState<PasswordErrors>({});
  const [failure, setFailure] = useState<unknown>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof values) => (e: ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = validatePassword(values);
    setErrors(invalid);
    setDone(false);
    setFailure(null);
    if (Object.keys(invalid).length || busy) return;
    setBusy(true);
    try {
      await authApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      setValues({ currentPassword: '', newPassword: '', confirm: '' });
      if (user.mustChangePassword) {
        const next = { ...user, mustChangePassword: false };
        updateUser(next);
        navigate(homeFor(next), { replace: true });
        return;
      }
      setDone(true);
    } catch (error) {
      const fields: PasswordErrors = fieldErrors(error);
      if (error instanceof ApiError) {
        if (error.code === 'ERR-AUTH-09') fields.currentPassword = error.message;
        if (error.code === 'ERR-AUTH-05' || error.code === 'ERR-AUTH-13') {
          fields.newPassword = error.message;
        }
      }
      setErrors(fields);
      setFailure(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card as="section" aria-labelledby="password-title">
      <CardBody>
        <h2 id="password-title" className="mb-4 font-display text-xl font-semibold text-brand-dark">
          Đổi mật khẩu
        </h2>
        <form onSubmit={submit} noValidate className="grid gap-4">
          {failure !== null && <ErrorBanner error={failure} />}
          {done && (
            <p role="status" className="text-success">
              Đã đổi mật khẩu. Các phiên đăng nhập trên thiết bị khác đã bị đăng xuất.
            </p>
          )}
          <FormField label="Mật khẩu hiện tại" required error={errors.currentPassword}>
            <Input
              type="password"
              autoComplete="current-password"
              value={values.currentPassword}
              onChange={set('currentPassword')}
            />
          </FormField>
          <FormField
            label="Mật khẩu mới"
            required
            error={errors.newPassword}
            hint="8–72 ký tự, gồm cả chữ và số"
          >
            <Input
              type="password"
              autoComplete="new-password"
              value={values.newPassword}
              onChange={set('newPassword')}
            />
          </FormField>
          <FormField label="Nhập lại mật khẩu mới" required error={errors.confirm}>
            <Input
              type="password"
              autoComplete="new-password"
              value={values.confirm}
              onChange={set('confirm')}
            />
          </FormField>
          <div>
            <Button type="submit" loading={busy}>
              Đổi mật khẩu
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

/**
 * Danh thiếp ở đầu SCR-16: triện chữ cái đầu trên nền màu khu (chàm / gỗ / son, §2.6), tên viết
 * bằng chữ đề mục, vai trò, email và số điện thoại đã lưu. Chỉ hiển thị; sửa ở form bên dưới.
 */
function NameCard({ user }: { user: CurrentUser }) {
  return (
    <div className="vc-paper flex min-w-0 overflow-hidden rounded-card border border-paper-edge bg-paper-light shadow-raised">
      <div
        className="relative grid w-24 shrink-0 place-items-center bg-brand sm:w-36"
        aria-hidden="true"
      >
        {/* Nan quạt chìm trên nền màu khu */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full opacity-20">
          {Array.from({ length: 9 }, (_, i) => (
            <line
              key={i}
              x1="50"
              y1="96"
              x2={50 + 46 * Math.cos(Math.PI * (1 - i / 8))}
              y2={96 - 46 * Math.sin(Math.PI * (1 - i / 8))}
              stroke="currentColor"
              strokeWidth="1.4"
              className="text-paper-light"
            />
          ))}
        </svg>
        <span className="relative grid size-14 -rotate-6 place-items-center rounded-[6px] border-[3px] border-paper-light bg-accent font-display text-3xl font-bold text-paper-light shadow-card sm:size-20 sm:text-4xl">
          {accountInitial(user.displayName)}
        </span>
      </div>
      <div className="grid min-w-0 flex-1 content-center gap-1 p-4 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-dark">
          {ROLE_LABEL[user.role]}
        </p>
        <p className="break-words font-display text-2xl font-semibold leading-tight text-ink sm:text-3xl">
          {user.displayName}
        </p>
        <p className="text-sm text-ink-muted [overflow-wrap:anywhere]">
          {user.email}
          {user.phone ? ` · ${user.phone}` : ''}
        </p>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <section className="mx-auto grid w-full max-w-2xl gap-6 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader title="Hồ sơ cá nhân" />
      <NameCard user={user} />
      {user.mustChangePassword && (
        <p role="alert" className="rounded-card border border-accent bg-paper-light p-4 text-ink">
          Bạn cần đổi mật khẩu trước khi tiếp tục. Mật khẩu ban đầu do Ban quản lý cấp chỉ dùng cho
          lần đăng nhập đầu tiên.
        </p>
      )}
      {!user.mustChangePassword && <ProfileForm user={user} />}
      <PasswordForm user={user} />
    </section>
  );
}
