import { useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { refreshSession } from '../../shared/api/client';
import { useAuth } from '../../shared/auth/AuthProvider';
import { formatDateTimeVN } from '../../shared/lib/format';
import { getMyArtisanProfile } from './api';
import { ApplicationJourney } from './ApplicationJourney';
import { ProfileForm } from './ProfileForm';
import { ProfileImages } from './ProfileImages';
import { Badge, heading, Page, panel, RequestStatus, useRequest } from './ui';

function SubmittedProfile() {
  const load = useCallback(async (signal: AbortSignal) => {
    const profile = await getMyArtisanProfile(signal);
    // The workspace guard also needs the new approval status in the session.
    if (profile.status === 'APPROVED' && !signal.aborted) {
      const session = await refreshSession();
      if (session?.user.artisanProfileStatus !== 'APPROVED')
        throw new Error('Session update failed');
    }
    return profile;
  }, []);
  const { data, error, reload } = useRequest(load);
  if (data?.status === 'APPROVED') return <Navigate to="/xuong" replace />;
  return (
    <Page title="Trạng thái hồ sơ" eyebrow="Hồ sơ nghệ nhân">
      {data ? (
        <>
          <ApplicationJourney
            status={data.status}
            submittedAt={data.submittedAt}
            submissionCount={data.submissionCount}
            reviewedAt={data.reviewedAt}
            onCheck={reload}
          />
          <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold">{data.ownerName}</h2>
              <Badge status={data.status} />
            </div>
            <p className="mt-2 text-ink-muted">
              Lần nộp {data.submissionCount} · {formatDateTimeVN(data.submittedAt)}
            </p>
            {data.status === 'REJECTED' && (
              <div className="mt-4 border-l-4 border-accent bg-red-50 p-4">
                <h3 className="font-semibold">Lý do từ chối</h3>
                <p className="whitespace-pre-wrap break-words">{data.rejectReason}</p>
                {data.reviewedAt && (
                  <p className="mt-1 text-sm">
                    Thời điểm từ chối: {formatDateTimeVN(data.reviewedAt)}
                  </p>
                )}
              </div>
            )}
          </section>
          <section className={panel}>
            <h2 className={heading}>Thông tin đã nộp</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt>Tên chủ hộ</dt>
                <dd className="font-semibold">{data.ownerName}</dd>
              </div>
              <div>
                <dt>Số CCCD</dt>
                <dd>{data.nationalIdMasked}</dd>
              </div>
              <div>
                <dt>Số điện thoại</dt>
                <dd>{data.phone}</dd>
              </div>
              <div>
                <dt>Địa chỉ xưởng</dt>
                <dd>{data.workshopAddress}</dd>
              </div>
            </dl>
          </section>
          {data.status === 'REJECTED' && <ProfileForm profile={data} onResubmitted={reload} />}
          <ProfileImages title="Ảnh xưởng" images={data.workshopImages} size="medium" />
          <ProfileImages title="Giấy chứng nhận" images={data.certificateImages} size="medium" />
        </>
      ) : (
        <RequestStatus error={error} reload={reload} />
      )}
    </Page>
  );
}

export default function OwnProfilePage() {
  const { user } = useAuth();
  return user?.artisanProfileStatus === 'APPROVED' ? (
    <Navigate to="/xuong" replace />
  ) : (
    <SubmittedProfile />
  );
}
