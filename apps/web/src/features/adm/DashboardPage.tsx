import { Link } from 'react-router-dom';
import { listArtisanProfiles } from './api';
import { Page, panel, RequestStatus, useRequest } from './ui';

const loadPending = (signal: AbortSignal) => listArtisanProfiles({}, signal);

export default function DashboardPage() {
  const { data, error, reload } = useRequest(loadPending);
  return (
    <Page title="Bảng làm việc quản trị">
      <section className={panel + ' max-w-md'}>
        <h2 className="text-lg font-semibold">Hồ sơ chờ duyệt</h2>
        {data ? (
          <p className="my-3 text-4xl font-bold text-brand-dark">{data.meta.total}</p>
        ) : (
          <RequestStatus error={error} reload={reload} />
        )}
        <Link className="font-semibold text-brand-dark underline" to="/quan-tri/ho-so">
          Mở hàng chờ duyệt
        </Link>
      </section>
    </Page>
  );
}
