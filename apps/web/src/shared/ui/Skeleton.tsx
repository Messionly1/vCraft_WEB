// Khung xương khi đang tải (NFR-18.2). Giữ đúng kích thước nội dung thật để trang không giật khi dữ liệu về.
import { cn } from './cn';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('rounded-control bg-paper-dark motion-safe:animate-pulse', className)}
    />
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

/** Thẻ giả cho lưới (ảnh tỉ lệ 4:3 + 2 dòng chữ), khớp Card + CardMedia + CardBody */
export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'overflow-hidden rounded-card border border-paper-edge bg-paper-light',
        className,
      )}
    >
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      <div className="flex flex-col gap-2 p-3 sm:p-4">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  );
}

/** Lưới thẻ giả; đặt trong vùng có aria-busy để trình đọc màn hình biết đang tải */
export function SkeletonGrid({ count = 8, className }: { count?: number; className?: string }) {
  return (
    <div role="status" aria-label="Đang tải" className={cn('grid gap-4', className)}>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}
