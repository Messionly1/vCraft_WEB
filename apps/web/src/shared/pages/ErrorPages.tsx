// SCR-15 Trang lỗi: không tìm thấy / không có quyền, có đường về trang phù hợp (NFR-19.3).
import { ButtonLink } from '../ui';

function ErrorLayout({ title, message }: { title: string; message: string }) {
  return (
    <section className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="font-display text-3xl font-semibold text-brand-dark">{title}</h1>
      <p className="mt-3 text-ink-muted">{message}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink to="/">Về trang chủ</ButtonLink>
        <ButtonLink to="/showroom" variant="secondary">
          Xem các hộ làm nghề
        </ButtonLink>
      </div>
    </section>
  );
}

export function NotFoundPage() {
  return (
    <ErrorLayout title="Không tìm thấy trang" message="Không tìm thấy nội dung bạn yêu cầu." />
  );
}

export function ForbiddenPage() {
  return (
    <ErrorLayout title="Không có quyền" message="Bạn không có quyền thực hiện thao tác này." />
  );
}
