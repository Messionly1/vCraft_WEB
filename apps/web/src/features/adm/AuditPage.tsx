import { useCallback, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { formatDateTimeVN } from '../../shared/lib/format';
import { Pagination } from '../../shared/ui/Pagination';
import { listAuditLogs } from './api';
import { input, Page, panel, primary, RequestStatus, useRequest } from './ui';

const actions: Record<Schemas['AuditAction'], string> = {
  PROFILE_APPROVE: 'Duyệt hồ sơ',
  PROFILE_REJECT: 'Từ chối hồ sơ',
  ARTISAN_CREATE: 'Tạo tài khoản hộ',
  ARTISAN_INITIAL_PASSWORD_CHANGE: 'Hộ đổi mật khẩu ban đầu',
  ACCOUNT_LOCK: 'Khóa tài khoản',
  ACCOUNT_UNLOCK: 'Mở khóa tài khoản',
  RFQ_CANCEL_VIOLATION: 'Hủy yêu cầu vi phạm',
  RFQ_VIEW_CLOSED_BIDS: 'Xem báo giá đã đóng',
  RFQ_VIEW_CONVERSATION: 'Xem kênh bàn bạc',
  NEWS_CREATE: 'Tạo tin',
  NEWS_UPDATE: 'Sửa tin',
  NEWS_DELETE: 'Xóa tin',
  NEWS_PIN: 'Ghim tin',
  NEWS_UNPIN: 'Bỏ ghim tin',
};

export default function AuditPage() {
  const [params, setParams] = useSearchParams();
  const load = useCallback(
    (signal: AbortSignal) =>
      listAuditLogs(
        {
          from: params.get('from') || undefined,
          to: params.get('to') || undefined,
          action: params.get('action') || undefined,
          actorId: params.get('actorId') || undefined,
          page: Number(params.get('page') ?? 1),
        },
        signal,
      ),
    [params],
  );
  const { data, error, reload } = useRequest(load);
  function filter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (typeof value === 'string' && value.trim()) next.set(key, value.trim());
    }
    setParams(next);
  }
  return (
    <Page title="Nhật ký quản trị">
      <form
        key={params.toString()}
        onSubmit={filter}
        className={panel + ' grid gap-3 sm:grid-cols-2 lg:grid-cols-4'}
      >
        <label>
          Từ ngày
          <input
            className={input}
            type="date"
            name="from"
            defaultValue={params.get('from') ?? ''}
          />
        </label>
        <label>
          Đến ngày
          <input className={input} type="date" name="to" defaultValue={params.get('to') ?? ''} />
        </label>
        <label>
          Thao tác
          <select className={input} name="action" defaultValue={params.get('action') ?? ''}>
            <option value="">Tất cả</option>
            {Object.entries(actions).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Mã người thực hiện (UUID)
          <input className={input} name="actorId" defaultValue={params.get('actorId') ?? ''} />
        </label>
        <button className={primary}>Lọc nhật ký</button>
        <p className="self-center text-sm sm:col-span-2">
          Mặc định hiển thị 7 ngày gần nhất theo giờ Việt Nam.
        </p>
      </form>
      {data ? (
        <>
          {data.items.length === 0 && <p>Không có thao tác phù hợp.</p>}
          <ul className="grid gap-3">
            {data.items.map((item) => (
              <li key={item.id} className={panel + ' min-w-0 break-words'}>
                <time dateTime={item.createdAt} className="text-sm">
                  {formatDateTimeVN(item.createdAt)}
                </time>
                <h2 className="font-semibold">{actions[item.action]}</h2>
                <p>Người thực hiện: {item.actor.displayName}</p>
                <p className="break-all text-sm text-ink-muted">
                  Mã người thực hiện: {item.actor.id}
                </p>
                <p>Đối tượng: {item.targetLabel}</p>
                {item.reason && <p>Lý do: {item.reason}</p>}
              </li>
            ))}
          </ul>
          <Pagination meta={data.meta} />
        </>
      ) : (
        <RequestStatus error={error} reload={reload} />
      )}
    </Page>
  );
}
