// SCR-15 Trang lỗi: không tìm thấy / không có quyền, có đường về trang phù hợp (NFR-19.3).
import { Link } from 'react-router-dom';

function ErrorLayout({ title, message }: { title: string; message: string }) {
  return (
    <section className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="font-display text-3xl font-semibold text-brand-dark">{title}</h1>
      <p className="mt-3 text-ink-muted">{message}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="rounded-md bg-brand px-4 py-2 text-paper hover:bg-brand-dark">
          Về trang chủ
        </Link>
        <Link to="/showroom" className="rounded-md border border-brand px-4 py-2 text-brand">
          Xem các hộ làm nghề
        </Link>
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
