import { useCallback, useState, type FormEvent } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ApiError } from '../../shared/api/client';
import { formatDateTimeVN } from '../../shared/lib/format';
import { approveArtisanProfile, getArtisanProfile, rejectArtisanProfile } from './api';
import { stampSeal } from '../../shared/ui/stampSeal';
import { ProfileImages } from './ProfileImages';
import {
  Badge,
  errorMessage,
  heading,
  input,
  Modal,
  Page,
  panel,
  primary,
  RequestStatus,
  secondary,
  useRequest,
} from './ui';

function Review({ id }: { id: string }) {
  const location = useLocation();
  const load = useCallback((signal: AbortSignal) => getArtisanProfile(id, signal), [id]);
  const { data, error, reload } = useRequest(load);
  const [decision, setDecision] = useState<'approve' | 'reject'>();
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  function openDecision(action: 'approve' | 'reject') {
    setNotice('');
    setReason('');
    setReasonError('');
    setDecision(action);
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !decision || data?.status !== 'PENDING') return;
    if (decision === 'reject' && reason.trim().length < 10) {
      setReasonError('Vui lòng nhập lý do (ít nhất 10 ký tự).');
      return;
    }
    setBusy(true);
    try {
      if (decision === 'approve') {
        await approveArtisanProfile(id);
        stampSeal('Đã duyệt');
      } else await rejectArtisanProfile(id, { reason: reason.trim() });
      setDecision(undefined);
      reload();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'ERR-ADM-06') setReasonError(err.message);
      else {
        setNotice(errorMessage(err));
        setDecision(undefined);
        if (err instanceof ApiError && err.status === 409 && err.code === 'ERR-ADM-07') reload();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page title="Chi tiết hồ sơ xét duyệt">
      <Link
        className="inline-flex min-h-touch items-center text-brand-dark underline"
        to={{ pathname: '/quan-tri/ho-so', search: location.state?.queueSearch ?? '' }}
      >
        Quay lại hàng chờ
      </Link>
      {notice && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-accent">
          {notice}
        </p>
      )}
      {data ? (
        <>
          <section className={panel}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">{data.ownerName}</h2>
              <Badge status={data.status} />
            </div>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt>Email</dt>
                <dd>{data.email}</dd>
              </div>
              <div>
                <dt>Trạng thái tài khoản</dt>
                <dd>{data.accountStatus === 'LOCKED' ? 'Bị khóa' : 'Hoạt động'}</dd>
              </div>
              {data.lockReason && (
                <div>
                  <dt>Lý do khóa</dt>
                  <dd>{data.lockReason}</dd>
                </div>
              )}
              <div>
                <dt>Số CCCD</dt>
                <dd>{data.nationalId}</dd>
              </div>
              <div>
                <dt>Số điện thoại</dt>
                <dd>{data.phone}</dd>
              </div>
              <div>
                <dt>Địa chỉ xưởng</dt>
                <dd>{data.workshopAddress}</dd>
              </div>
              {data.submittedAt && (
                <div>
                  <dt>Nộp gần nhất</dt>
                  <dd>{formatDateTimeVN(data.submittedAt)}</dd>
                </div>
              )}
              {data.submissionCount !== undefined && (
                <div>
                  <dt>Số lần nộp</dt>
                  <dd>{data.submissionCount}</dd>
                </div>
              )}
            </dl>
          </section>
          <ProfileImages title="Ảnh xưởng" images={data.workshopImages} size="large" />
          <ProfileImages title="Giấy chứng nhận" images={data.certificateImages} size="large" />
          <section className={panel}>
            <h2 className={heading}>Lịch sử nộp hồ sơ</h2>
            {data.submissions.length === 0 ? (
              <p>Chưa có lần nộp nào.</p>
            ) : (
              <ol className="divide-y divide-paper-dark">
                {data.submissions.map((s) => (
                  <li key={s.submissionNo} className="space-y-1 py-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <strong>Lần nộp {s.submissionNo}</strong>
                      <Badge status={s.decision} />
                    </div>
                    <p>Nộp lúc {formatDateTimeVN(s.submittedAt)}</p>
                    {s.decidedAt && <p>Thời điểm xét duyệt: {formatDateTimeVN(s.decidedAt)}</p>}
                    {s.decidedByName && <p>Người xét duyệt: {s.decidedByName}</p>}
                    {s.reason && (
                      <p className="whitespace-pre-wrap break-words">Lý do: {s.reason}</p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>
          {data.status === 'PENDING' && (
            <div className="flex justify-end gap-3">
              <button type="button" className={secondary} onClick={() => openDecision('reject')}>
                Từ chối
              </button>
              <button type="button" className={primary} onClick={() => openDecision('approve')}>
                Duyệt
              </button>
            </div>
          )}
          {decision && (
            <Modal
              title={decision === 'approve' ? 'Duyệt hồ sơ' : 'Từ chối hồ sơ'}
              busy={busy}
              close={() => setDecision(undefined)}
            >
              <form onSubmit={confirm}>
                {decision === 'approve' ? (
                  <p>Bạn xác nhận duyệt hồ sơ của {data.ownerName}?</p>
                ) : (
                  <>
                    <label htmlFor="reason" className="mb-1 block font-medium">
                      Lý do từ chối (10–500 ký tự)
                    </label>
                    <textarea
                      id="reason"
                      rows={4}
                      maxLength={500}
                      value={reason}
                      disabled={busy}
                      aria-invalid={!!reasonError}
                      aria-describedby={reasonError ? 'reason-error' : undefined}
                      onChange={(e) => {
                        setReason(e.target.value);
                        setReasonError('');
                      }}
                      className={input}
                    />
                    {reasonError && (
                      <p id="reason-error" role="alert" className="text-accent">
                        {reasonError}
                      </p>
                    )}
                  </>
                )}
                <div className="mt-4 flex justify-end gap-3">
                  <button
                    type="button"
                    className={secondary}
                    disabled={busy}
                    onClick={() => setDecision(undefined)}
                  >
                    Hủy
                  </button>
                  <button type="submit" className={primary} disabled={busy}>
                    {busy
                      ? 'Đang xử lý…'
                      : decision === 'approve'
                        ? 'Xác nhận duyệt'
                        : 'Xác nhận từ chối'}
                  </button>
                </div>
              </form>
            </Modal>
          )}
        </>
      ) : (
        <RequestStatus error={error} reload={reload} />
      )}
    </Page>
  );
}

export default function DetailPage() {
  const { profileId = '' } = useParams();
  return <Review key={profileId} id={profileId} />;
}
