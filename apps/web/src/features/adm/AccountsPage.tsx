import { useCallback, useState, type FormEvent } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { ApiError, type Schemas } from '../../shared/api/client';
import { formatDateTimeVN } from '../../shared/lib/format';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  FormField,
  Input,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  StatusBadge,
  Textarea,
} from '../../shared/ui';
import { parseAccountsQuery, roleLabels, statusLabels, validateAccountReason } from './accounts';
import { listUsers, lockUser, unlockUser } from './api';
import { Modal, useRequest } from './ui';

type Account = Schemas['UserAdminItem'];
type Conflict = { id: string; email: string; error: ApiError };

function AccountCard({
  initial,
  conflict,
  onConflict,
  onChanged,
}: {
  initial: Account;
  conflict?: Conflict;
  onConflict: (conflict: Conflict) => void;
  onChanged: () => void;
}) {
  const [account, setAccount] = useState(initial);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const locking = account.status === 'ACTIVE';
  const action = locking ? 'Khóa' : 'Mở khóa';
  const target = `${action} tài khoản ${account.email}`;
  const fieldError = validateAccountReason(locking ? 'lock' : 'unlock', text);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (fieldError || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const value = text.trim();
      const updated = locking
        ? await lockUser(account.id, { reason: value })
        : await unlockUser(account.id, value ? { note: value } : {});
      setAccount(updated);
      setOpen(false);
      onChanged();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.code === 'ERR-ADM-09') {
        setOpen(false);
        onConflict({ id: account.id, email: account.email, error: err });
      } else {
        setError(err);
      }
    } finally {
      setBusy(false);
    }
  }

  const created = formatDateTimeVN(account.createdAt).split(' ')[0];
  return (
    // One register line per account: columns from md up, a compact two-line entry on phones.
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 [overflow-wrap:anywhere] md:grid md:gap-x-4 md:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1.5fr)_6rem_6.5rem] md:items-center">
      <div className="flex min-w-0 basis-full items-center gap-3">
        <span
          aria-hidden="true"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-100 font-display text-lg font-bold text-brand-800"
        >
          {account.displayName.trim().charAt(0).toUpperCase() || '?'}
        </span>
        <div className="min-w-0">
          <h2 className="font-semibold leading-snug">{account.displayName}</h2>
          <p className="text-sm text-ink-muted">{account.email}</p>
        </div>
      </div>
      <p className="text-sm">
        <span className="sr-only">Vai trò: </span>
        {account.role === 'ADMIN' ? 'Quản trị viên' : roleLabels[account.role]}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <StatusBadge kind="account" status={account.status} />
        {account.role === 'ARTISAN' &&
          (account.artisanProfileStatus ? (
            <StatusBadge kind="artisanProfile" status={account.artisanProfileStatus} />
          ) : (
            <span className="text-xs text-ink-muted">Chưa có hồ sơ</span>
          ))}
      </div>
      <p className="text-sm tabular-nums text-ink-muted">
        <span className="md:sr-only">Tạo ngày </span>
        {created}
      </p>
      <div className="ml-auto md:ml-0 md:justify-self-end">
        <Button
          variant="secondary"
          size="sm"
          aria-label={target}
          onClick={() => {
            setText('');
            setError(undefined);
            setTouched(false);
            setOpen(true);
          }}
        >
          {action}
        </Button>
      </div>
      {!locking && (
        <p className="basis-full text-sm text-danger md:col-span-5">
          <span className="font-semibold">Lý do khóa:</span> {account.lockReason || '—'}
        </p>
      )}
      {conflict && (
        <div className="basis-full md:col-span-5">
          <ErrorBanner error={conflict.error} />
        </div>
      )}
      {open && (
        <Modal title={target} close={() => setOpen(false)} busy={busy}>
          <form noValidate onSubmit={submit} className="space-y-4">
            <FormField
              label={locking ? 'Lý do khóa' : 'Ghi chú mở khóa'}
              required={locking}
              hint={locking ? 'Từ 10 đến 500 ký tự.' : 'Không bắt buộc, tối đa 500 ký tự.'}
              error={touched ? fieldError : undefined}
            >
              <Textarea
                value={text}
                disabled={busy}
                onChange={(e) => setText(e.target.value)}
                onBlur={() => setTouched(true)}
              />
            </FormField>
            {error != null && <ErrorBanner error={error} />}
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                aria-label={`Hủy thao tác với ${account.email}`}
                onClick={() => setOpen(false)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                variant={locking ? 'danger' : 'primary'}
                loading={busy}
                aria-label={`Xác nhận ${action.toLowerCase()} tài khoản ${account.email}`}
              >
                Xác nhận {action.toLowerCase()}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function AccountsList({ role, status, q, page }: ReturnType<typeof parseAccountsQuery>) {
  const load = useCallback(
    (signal: AbortSignal) => listUsers({ role, status, q, page }, signal),
    [role, status, q, page],
  );
  const { data, error, reload } = useRequest(load);
  const [conflict, setConflict] = useState<Conflict>();
  const items = data?.items.filter((account) => account.role !== 'ADMIN');
  return (
    <>
      {conflict && !items?.some((account) => account.id === conflict.id) && (
        <ErrorBanner title={conflict.email} error={conflict.error} />
      )}
      {error ? (
        <ErrorBanner error={error} onRetry={reload} />
      ) : !data || !items ? (
        <div role="status" aria-label="Đang tải tài khoản">
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <>
          {items.length ? (
            <Card className="overflow-hidden">
              <div
                aria-hidden="true"
                className="hidden gap-x-4 border-b border-paper-edge bg-paper-dark/40 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-ink-muted md:grid md:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1.5fr)_6rem_6.5rem]"
              >
                <span>Tài khoản</span>
                <span>Vai trò</span>
                <span>Trạng thái</span>
                <span>Ngày tạo</span>
                <span />
              </div>
              <ul className="divide-y divide-paper-edge">
                {items.map((account) => (
                  <li key={account.id} className="min-w-0">
                    <AccountCard
                      initial={account}
                      conflict={conflict?.id === account.id ? conflict : undefined}
                      onConflict={(notice) => {
                        setConflict(notice);
                        reload();
                      }}
                      onChanged={() => {
                        if (conflict?.id === account.id) setConflict(undefined);
                        if (status !== 'ALL') reload();
                      }}
                    />
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <EmptyState title="Không có tài khoản phù hợp" />
          )}
          <Pagination meta={data.meta} />
        </>
      )}
    </>
  );
}

export default function AccountsPage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const query = parseAccountsQuery(params);
  function update(key: 'role' | 'status' | 'q', value: string) {
    const next = new URLSearchParams(params);
    if (!value || (key !== 'q' && value === 'ALL')) next.delete(key);
    else next.set(key, value);
    next.delete('page');
    setParams(next);
  }
  return (
    <section className="mx-auto max-w-page space-y-5 px-4 py-8">
      <PageHeader
        title="Quản lý tài khoản"
        description="Người mua và hộ làm nghề. Khóa tài khoản cần ghi lý do; mọi thao tác được ghi vào nhật ký quản trị."
      />
      {/* Key riêng cho form: trùng key với AccountsList (cùng cấp) thì React bỏ sót form cũ trong DOM. */}
      <form
        noValidate
        key={`filters-${location.key}`}
        className="grid items-end gap-3 md:grid-cols-[1fr_1fr_2fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          update('q', String(new FormData(e.currentTarget).get('q') ?? '').trim());
        }}
      >
        <FormField label="Vai trò">
          <Select value={query.role} onChange={(e) => update('role', e.target.value)}>
            {Object.entries(roleLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Trạng thái tài khoản">
          <Select value={query.status} onChange={(e) => update('status', e.target.value)}>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Tìm theo email hoặc tên hiển thị">
          <Input type="search" name="q" defaultValue={query.q} maxLength={100} />
        </FormField>
        <Button type="submit">Tìm kiếm</Button>
      </form>
      <AccountsList key={location.key} {...query} />
    </section>
  );
}
