// "Thanh lối tắt xưởng" (đợt UX 38): trên điện thoại, nghệ nhân đứng giữa xưởng một tay cầm quạt, nên
// bốn lối hay dùng nằm sát ngón cái ở đáy màn hình, giữa là nút tròn "Ghi mốc". Đang ở trang một lô thì
// nút mở thẳng form ghi mốc của lô đó; ở chỗ khác thì mở bảng chọn lô đang làm. Từ md trở lên ẩn hẳn.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../shared/auth/AuthProvider';
import { useLoad } from '../../shared/api/useLoad';
import { formatCalendarDate } from '../../shared/lib/format';
import { ErrorBanner, SkeletonText } from '../../shared/ui';
import { cn } from '../../shared/ui/cn';
import { listMyBatches } from './api';
import { batchInPath, showWorkshopDock } from './dockRules';
import './workshopDock.css';

const ICON = {
  board: 'M4 6h16M4 12h16M4 18h10',
  batch: 'M6 20l3-15M10 20l2-15M14 20l1-15M18 20l-1-15M6 11h12',
  allotment: 'M3 15q9 6 18 0l-2 4H5ZM9 15q3-7 6 0',
  bid: 'M4 7h16v11H4ZM4 7l8 6 8-6',
} as const;

const LINKS = [
  { to: '/xuong', label: 'Bảng', icon: ICON.board, end: true },
  { to: '/xuong/lo', label: 'Lô', icon: ICON.batch, end: false },
  { to: '/xuong/phan-viec', label: 'Phần việc', icon: ICON.allotment, end: false },
  { to: '/xuong/bao-gia', label: 'Báo giá', icon: ICON.bid, end: false },
];

function DockLink({ to, label, icon, end }: (typeof LINKS)[number]) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => cn('vc-wsdock-link', isActive && 'is-active')}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="vc-wsdock-icon">
        <path d={icon} />
      </svg>
      <span>{label}</span>
    </NavLink>
  );
}

function BatchPicker({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const load = useCallback(
    (signal: AbortSignal) => listMyBatches({ page: 1, status: 'IN_PRODUCTION' }, signal),
    [],
  );
  const { resource, reload } = useLoad(load);
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="vc-wsdock-picker-title"
      className="vc-wsdock-sheet"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="grid gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <span aria-hidden="true" className="mx-auto h-1 w-10 rounded-full bg-paper-edge" />
        <div className="flex items-center justify-between gap-3">
          <h2 id="vc-wsdock-picker-title" className="font-display text-xl font-bold">
            Ghi mốc cho lô nào?
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-control text-2xl leading-none text-ink-muted hover:bg-brand-50"
            aria-label="Đóng"
          >
            ×
          </button>
        </div>
        {resource.status === 'loading' && <SkeletonText lines={4} />}
        {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
        {resource.status === 'ready' &&
          (resource.data.items.length ? (
            <ul className="grid max-h-[55vh] gap-2 overflow-y-auto">
              {resource.data.items.map((batch) => (
                <li key={batch.id}>
                  <Link
                    to={`/xuong/lo/${batch.id}/moc/moi`}
                    onClick={onClose}
                    className="flex min-h-touch items-center gap-3 rounded-control border border-paper-edge bg-paper-light px-3 py-2 hover:border-brand"
                  >
                    <span className="grid min-w-0 flex-1">
                      <span className="truncate font-semibold">{batch.product.name}</span>
                      <span className="text-xs text-ink-muted">
                        Lô {batch.code} · {batch.milestoneCount} mốc · từ{' '}
                        {formatCalendarDate(batch.startDate)}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-brand">
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">
              Chưa có lô đang làm.{' '}
              <Link to="/xuong/lo" onClick={onClose} className="font-semibold text-brand underline">
                Tạo lô mới
              </Link>
            </p>
          ))}
      </div>
    </dialog>
  );
}

export function WorkshopDock() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [picking, setPicking] = useState(false);
  useEffect(() => setPicking(false), [pathname]);
  if (!showWorkshopDock(pathname, user)) return null;
  const batchId = batchInPath(pathname);
  return (
    <>
      <nav aria-label="Lối tắt xưởng" data-dock-bar className="vc-wsdock md:hidden">
        <DockLink {...LINKS[0]!} />
        <DockLink {...LINKS[1]!} />
        <button
          type="button"
          className="vc-wsdock-capture"
          aria-haspopup={batchId ? undefined : 'dialog'}
          onClick={() => (batchId ? navigate(`/xuong/lo/${batchId}/moc/moi`) : setPicking(true))}
        >
          <span aria-hidden="true" className="vc-wsdock-capture-seal">
            <svg viewBox="0 0 24 24" className="vc-wsdock-icon">
              <path d="M4 8h3l2-2.5h6L17 8h3v11H4Z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
          </span>
          <span>Ghi mốc</span>
        </button>
        <DockLink {...LINKS[2]!} />
        <DockLink {...LINKS[3]!} />
      </nav>
      {/* Keeps the footer's last line from hiding behind the dock. */}
      <div aria-hidden="true" className="h-[4.75rem] md:hidden" />
      {picking && <BatchPicker onClose={() => setPicking(false)} />}
    </>
  );
}
