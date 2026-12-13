// Cuộn tranh ngang cho tiêu đề "Nhật ký sản xuất" (SCR-06): hai trục gỗ đứng giữa, khi cuộn tới
// thì lăn ra hai bên và trải tờ giấy dó có tiêu đề. Chữ luôn có trong DOM; chỉ phần hình mở ra.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import './handscroll.css';

export function Handscroll({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setOpen(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setOpen(true);
        observer.disconnect();
      },
      { rootMargin: '0px 0px -15% 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} className="vc-qrscroll" data-open={open || undefined}>
      <div className="vc-qrscroll-paper">{children}</div>
      <span aria-hidden="true" className="vc-qrscroll-roll is-left" />
      <span aria-hidden="true" className="vc-qrscroll-roll is-right" />
    </div>
  );
}
