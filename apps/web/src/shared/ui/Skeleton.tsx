// Khung xương khi đang tải (NFR-18.2). Giữ đúng kích thước nội dung thật để trang không giật khi dữ liệu về.
import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from './cn';

// One observer for every placeholder: the sheen runs only while the placeholder is on screen. An
// endless sheen far off screen (a lazy image down the page, a section skipped by an anchor jump)
// otherwise keeps the browser producing frames for nothing.
let sheenObserver: IntersectionObserver | undefined;
function watchSheen() {
  sheenObserver ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      (entry.target as HTMLElement).dataset.sheen = entry.isIntersecting ? 'on' : 'off';
    }
  });
  return sheenObserver;
}

export function Skeleton({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver !== 'function') return;
    const observer = watchSheen();
    observer.observe(el);
    return () => observer.unobserve(el);
  }, []);
  return (
    <div ref={ref} aria-hidden="true" className={cn('vc-skeleton rounded-control', className)} />
  );
}

/** n dòng chữ giả; dòng cuối ngắn hơn */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          className={cn('h-4', i === lines - 1 && lines > 1 ? 'w-2/3' : 'w-full')}
        />
      ))}
    </div>
  );
}

/** Thẻ giả khớp với khung ảnh và phần chữ của thẻ thật. */
export function SkeletonCard({
  className,
  mediaClassName = 'aspect-[4/3]',
  children,
}: {
  className?: string;
  mediaClassName?: string | null;
  children?: ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'overflow-hidden rounded-card border border-paper-edge bg-paper-light',
        className,
      )}
    >
      {mediaClassName && <Skeleton className={cn('w-full rounded-none', mediaClassName)} />}
      <div className="flex flex-col gap-2 p-3 sm:p-4">{children ?? <SkeletonText lines={2} />}</div>
    </div>
  );
}

/** Lưới thẻ giả; đặt trong vùng có aria-busy để trình đọc màn hình biết đang tải */
export function SkeletonGrid({
  count = 8,
  className,
  mediaClassName,
  children,
}: {
  count?: number;
  className?: string;
  mediaClassName?: string | null;
  children?: ReactNode;
}) {
  return (
    <div role="status" aria-label="Đang tải" className={cn('grid gap-4', className)}>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} mediaClassName={mediaClassName}>
          {children}
        </SkeletonCard>
      ))}
    </div>
  );
}
