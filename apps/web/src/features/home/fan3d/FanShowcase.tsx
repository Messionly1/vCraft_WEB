// Khối "Cấu tạo chiếc quạt" trên trang chủ. three.js chỉ được tải khi khối sắp vào màn hình,
// để không ảnh hưởng LCP của hero (ADR-16).
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Skeleton } from '../../../shared/ui';

const FanStudio = lazy(() => import('./FanStudio'));

function Placeholder() {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-center">
      <Skeleton className="order-2 h-64 lg:order-1" />
      <Skeleton className="order-1 aspect-[5/4] w-full rounded-card lg:order-2" />
    </div>
  );
}

export function FanShowcase() {
  const anchor = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = anchor.current;
    if (!el || near) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [near]);

  return (
    <section
      id="cau-tao"
      aria-labelledby="cau-tao-title"
      className="vc-night vc-fold-edge scroll-mt-20 text-paper-light"
    >
      <div className="mx-auto max-w-page px-4 py-14 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-300 sm:text-sm">
            Cấu tạo chiếc quạt
          </p>
          <h2
            id="cau-tao-title"
            className="mt-3 font-display text-4xl font-semibold leading-tight text-paper-light sm:text-5xl"
          >
            Bốn lớp, một đôi tay
          </h2>
          <p className="mt-4 text-lg text-paper-light/80">
            Nan tre, giấy bồi, nét vẽ và chiếc đinh chốt. Xoay, khép mở và tách từng lớp để thấy một
            chiếc quạt Chàng Sơn được làm nên như thế nào.
          </p>
        </div>
        <div ref={anchor} className="mt-10">
          {near ? (
            <Suspense fallback={<Placeholder />}>
              <FanStudio />
            </Suspense>
          ) : (
            <Placeholder />
          )}
        </div>
      </div>
    </section>
  );
}
