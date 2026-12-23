// SCR-36 "Sân đình" (đợt UX 39): ba ô việc của Admin và sổ bộ gần đây. Chỉ là hàng việc cần làm,
// không phải thống kê (thống kê Admin đã hủy ở BRD v1.3).
import { Link } from 'react-router-dom';
import { listDispatchBoard } from '../rfq/api';
import { listArtisanProfiles, listAuditLogs } from './api';
import { AUDIT_ACTIONS, LONG_WAIT_DAYS, auditTone, waitingDays, waitingLabel } from './courtyard';
import { Page, secondary, useRequest } from './ui';
import { ActionLink } from '../../shared/ui/ActionLink';
import { formatDateTimeVN } from '../../shared/lib/format';
import { ButtonLink, Card, cn } from '../../shared/ui';

// Each tile loads on its own: one failing request (say the audit log) must not hide the
// pending count or the shortcuts, which the admin needs most.
async function loadPending(signal: AbortSignal) {
  const pending = await listArtisanProfiles({}, signal);
  const oldest = pending.items.reduce<string | undefined>(
    (min, item) => (!min || item.submittedAt < min ? item.submittedAt : min),
    undefined,
  );
  return { total: pending.meta.total, oldestWait: oldest ? waitingDays(oldest) : undefined };
}

async function loadOpenRequests(signal: AbortSignal) {
  const [sent, bidding] = await Promise.all([
    listDispatchBoard({ status: 'SENT', page: 1 }, signal),
    listDispatchBoard({ status: 'BIDDING', page: 1 }, signal),
  ]);
  return sent.meta.total + bidding.meta.total;
}

async function loadAudit(signal: AbortSignal) {
  return (await listAuditLogs({ page: 1 }, signal)).items.slice(0, 6);
}

function TileStatus({ error, reload }: { error?: string; reload: () => void }) {
  return error ? (
    <div role="alert" className="mt-2 grid justify-items-start gap-2 text-sm">
      <p className="text-accent">{error}</p>
      <button type="button" className={secondary} onClick={reload}>
        Thử lại
      </button>
    </div>
  ) : (
    <p role="status" className="mt-2 text-sm text-ink-muted">
      Đang tải…
    </p>
  );
}

const eyebrow = 'text-xs font-semibold uppercase tracking-[0.16em] text-brand-dark';
const sealTone = {
  good: 'border-success text-success',
  bad: 'border-accent text-accent',
  plain: 'border-ink-faint text-ink-muted',
} as const;
const sealText = { good: 'Ấn', bad: 'Bác', plain: 'Ghi' } as const;

export default function DashboardPage() {
  const pending = useRequest(loadPending);
  const open = useRequest(loadOpenRequests);
  const audit = useRequest(loadAudit);
  return (
    <Page
      title="Bảng làm việc quản trị"
      description="Sân đình của làng: hồ sơ chờ xét, sàn đang họp chợ và sổ bộ ghi lại mọi việc đã làm."
    >
      <>
        <div className="grid gap-4 md:grid-cols-3">
          <Card padded className="grid content-between gap-3">
            <div>
              <p className={eyebrow}>Hàng chờ của làng</p>
              <h2 className="mt-1 font-display text-xl font-semibold">Hồ sơ chờ duyệt</h2>
              {!pending.data && <TileStatus error={pending.error} reload={pending.reload} />}
              {pending.data && (
                <p
                  className="mt-2 font-display text-5xl font-semibold tabular-nums text-accent"
                  aria-label={`${pending.data.total} hồ sơ chờ duyệt`}
                >
                  {pending.data.total}
                </p>
              )}
              {pending.data?.oldestWait !== undefined && (
                <p
                  className={cn(
                    'mt-1 text-sm',
                    pending.data.oldestWait >= LONG_WAIT_DAYS
                      ? 'font-semibold text-accent'
                      : 'text-ink-muted',
                  )}
                >
                  Hồ sơ chờ lâu nhất: {waitingLabel(pending.data.oldestWait).toLowerCase()}
                </p>
              )}
            </div>
            <ButtonLink to="/quan-tri/ho-so" className="justify-self-start">
              Mở hàng chờ duyệt
            </ButtonLink>
          </Card>
          <Card padded className="grid content-between gap-3">
            <div>
              <p className={eyebrow}>Phiên chợ sỉ</p>
              <h2 className="mt-1 font-display text-xl font-semibold">Yêu cầu đang mở</h2>
              {open.data === undefined ? (
                <TileStatus error={open.error} reload={open.reload} />
              ) : (
                <p
                  className="mt-2 font-display text-5xl font-semibold tabular-nums text-cham"
                  aria-label={`${open.data} yêu cầu đang mở`}
                >
                  {open.data}
                </p>
              )}
              <p className="mt-1 text-sm text-ink-muted">Đã đăng hoặc đang nhận báo giá</p>
            </div>
            <ButtonLink to="/quan-tri/dieu-phoi" variant="secondary" className="justify-self-start">
              Mở bảng điều phối
            </ButtonLink>
          </Card>
          <Card padded className="grid content-start gap-3">
            <p className={eyebrow}>Công việc quản trị</p>
            <h2 className="font-display text-xl font-semibold">Sổ quản lý làng</h2>
            <nav aria-label="Tác vụ quản trị" className="flex flex-wrap gap-2">
              <ActionLink to="/quan-tri/tai-khoan/tao-nghe-nhan">Tạo tài khoản hộ</ActionLink>
              <ActionLink to="/quan-tri/tin-tuc/moi">Đăng tin</ActionLink>
              <ActionLink to="/quan-tri/tai-khoan">Tài khoản</ActionLink>
              <ActionLink to="/quan-tri/nhat-ky">Nhật ký</ActionLink>
            </nav>
          </Card>
        </div>
        <Card padded className="grid gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-semibold">Sổ bộ gần đây</h2>
            <Link
              to="/quan-tri/nhat-ky"
              className="inline-flex min-h-touch items-center text-sm font-semibold text-brand underline"
            >
              Xem toàn bộ nhật ký
            </Link>
          </div>
          {!audit.data ? (
            <TileStatus error={audit.error} reload={audit.reload} />
          ) : audit.data.length ? (
            <ol className="grid">
              {audit.data.map((entry) => {
                const tone = auditTone(entry.action);
                return (
                  <li
                    key={entry.id}
                    className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 border-b border-dashed border-paper-edge py-2 last:border-0"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'mt-0.5 grid h-8 w-8 rotate-[-6deg] place-items-center rounded-[0.3rem] border-2 font-display text-xs font-bold',
                        sealTone[tone],
                      )}
                    >
                      {sealText[tone]}
                    </span>
                    <div className="min-w-0 text-sm">
                      <p>
                        <strong>{AUDIT_ACTIONS[entry.action]}</strong>
                        {' · '}
                        <span className="[overflow-wrap:anywhere]">{entry.targetLabel}</span>
                      </p>
                      <p className="text-xs text-ink-muted">
                        {entry.actor.displayName} · {formatDateTimeVN(entry.createdAt)}
                        {entry.reason ? ` · Lý do: ${entry.reason}` : ''}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="text-sm text-ink-muted">Sổ bộ chưa ghi việc nào.</p>
          )}
        </Card>
      </>
    </Page>
  );
}
