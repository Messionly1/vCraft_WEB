import { listArtisanProfiles } from './api';
import { Page, RequestStatus, useRequest } from './ui';
import { ActionLink } from '../../shared/ui/ActionLink';
import { ButtonLink, Card, CardBody } from '../../shared/ui';

const loadPending = (signal: AbortSignal) => listArtisanProfiles({}, signal);

export default function DashboardPage() {
  const { data, error, reload } = useRequest(loadPending);
  return (
    <Page title="Bảng làm việc quản trị">
      <p className="max-w-2xl text-ink-muted">
        Theo dõi hồ sơ hộ làm nghề và các tác vụ quản trị của làng.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <Card padded className="grid content-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-dark">
              Hàng chờ của làng
            </p>
            <h2 className="mt-2 font-display text-xl font-semibold">Hồ sơ chờ duyệt</h2>
            {data ? (
              <p
                className="mt-3 font-display text-5xl font-semibold text-accent"
                aria-label={`${data.meta.total} hồ sơ chờ duyệt`}
              >
                {data.meta.total}
              </p>
            ) : (
              <RequestStatus error={error} reload={reload} />
            )}
          </div>
          <ButtonLink to="/quan-tri/ho-so" className="justify-self-start">
            Mở hàng chờ duyệt
          </ButtonLink>
        </Card>
        <Card>
          <CardBody className="gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-dark">
              Công việc quản trị
            </p>
            <h2 className="font-display text-xl font-semibold">Sổ quản lý làng</h2>
            <p className="text-sm text-ink-muted">
              Tạo tài khoản cho hộ làm nghề và xem các thay đổi đã được ghi nhận.
            </p>
            <nav aria-label="Tác vụ quản trị" className="flex flex-wrap gap-2 pt-2">
              <ActionLink to="/quan-tri/tai-khoan/tao-nghe-nhan">Tạo tài khoản hộ</ActionLink>
              <ActionLink to="/quan-tri/nhat-ky">Xem nhật ký</ActionLink>
            </nav>
          </CardBody>
        </Card>
      </div>
    </Page>
  );
}
