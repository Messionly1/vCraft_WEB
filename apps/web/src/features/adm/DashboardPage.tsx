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
        <Link className="inline-flex min-h-touch items-center font-semibold text-brand-dark underline" to="/quan-tri/ho-so">
          Mở hàng chờ duyệt
        </Link>
      </section>
      <nav className="flex flex-wrap gap-x-4 text-brand-dark underline">
        <Link className="inline-flex min-h-touch items-center" to="/quan-tri/tai-khoan/tao-nghe-nhan">Tạo tài khoản hộ làm nghề</Link>
        <Link className="inline-flex min-h-touch items-center" to="/quan-tri/nhat-ky">Nhật ký quản trị</Link>
      </nav>
    </Page>
  );
}
