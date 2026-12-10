// Cổng làng ở trang đăng nhập: ảnh làng quạt thật phía sau hai cánh cổng sơn then khép hờ.
// Đăng nhập thành công thì cổng mở toang rồi mới chuyển trang (tối đa GATE_MS, bỏ qua khi giảm chuyển động).
import { cn } from '../../../shared/ui';
import village from '../assets/village.webp';
import './gate.css';

export const GATE_MS = 650;

/** Whether the door-opening moment should play before leaving the page. */
export function gateCanPlay(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return (
    window.matchMedia('(min-width: 768px)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function Door({ side }: { side: 'left' | 'right' }) {
  return (
    <div className={cn('vc-gate-door', `is-${side}`)}>
      <span className="vc-gate-panel" />
      <span className="vc-gate-panel" />
      <span className="vc-gate-ring" />
    </div>
  );
}

export function VillageGate({ open }: { open: boolean }) {
  return (
    <div aria-hidden="true" className={cn('vc-gate relative hidden overflow-hidden rounded-card shadow-raised md:block', open && 'is-open')}>
      <img
        src={village}
        alt=""
        width={1200}
        height={801}
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-[30%_50%]"
      />
      <div className="vc-gate-light absolute inset-0" />
      <div className="vc-gate-doors absolute inset-0">
        <Door side="left" />
        <Door side="right" />
        <span className="vc-gate-seal">Chàng Sơn</span>
      </div>
      <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-ink/70 to-transparent px-8 pb-16 pt-8">
        <p className="font-display text-3xl font-semibold leading-tight text-paper-light lg:text-4xl">
          Mời vào làng quạt
        </p>
        <p className="mt-2 max-w-xs text-sm text-paper-light/90">
          Hơn trăm năm nan tre, giấy dó và màu son, nay mở cổng đón khách mua sỉ.
        </p>
      </div>
      <p className="absolute bottom-3 right-4 rounded-pill bg-ink/70 px-3 py-1 text-xs text-paper-light">
        Ảnh: Quạt Chàng Sơn (quatchangson.vn)
      </p>
    </div>
  );
}

/** Mobile: a short photo banner above the form, no doors. */
export function VillageBanner() {
  return (
    <div aria-hidden="true" className="relative -mx-4 mb-6 h-32 overflow-hidden md:hidden">
      <img
        src={village}
        alt=""
        width={1200}
        height={801}
        decoding="async"
        className="h-full w-full object-cover object-[30%_45%]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-paper to-transparent" />
    </div>
  );
}
