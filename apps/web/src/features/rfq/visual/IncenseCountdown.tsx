// Hạn nhận báo giá vẽ thành một nén nhang: que ngắn dần theo thời gian còn lại, tàn đỏ rực khi còn < 24 giờ.
// Chỉ là hiển thị: hết giờ thì đổi chữ, không tải lại hay đổi dữ liệu (máy chủ vẫn là nơi quyết định).
import { useEffect, useState } from 'react';
import { cn } from '../../../shared/ui';
import { bidClosesAt, incenseLeft, remainingLabel } from './rfqVisual';
import './rfqVisual.css';

const DAY = 86_400_000;

function useNow(stopAt: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (Date.now() >= stopAt) return;
    const timer = window.setInterval(() => {
      const next = Date.now();
      setNow(next);
      if (next >= stopAt) window.clearInterval(timer);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [stopAt]);
  return now;
}

export function IncenseCountdown({
  bidDeadline,
  postedAt,
  size = 'lg',
  className,
}: {
  bidDeadline: string;
  postedAt?: string;
  size?: 'sm' | 'lg';
  className?: string;
}) {
  const closesAt = bidClosesAt(bidDeadline);
  const now = useNow(closesAt);
  const left = closesAt - now;
  const label = remainingLabel(left);
  const urgent = label !== null && left < DAY;
  const share = incenseLeft(closesAt, now, postedAt);
  return (
    <div
      className={cn(
        'vc-incense flex items-center gap-3',
        size === 'sm' ? 'text-xs' : 'text-sm',
        urgent && 'is-urgent',
        label === null && 'is-out',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn('vc-incense-stick', size === 'sm' ? 'w-20' : 'w-36 sm:w-48')}
      >
        <span
          className="vc-incense-burn"
          style={{ width: `${Math.max(share * 100, label ? 4 : 0)}%` }}
        >
          {label && (
            <>
              <span className="vc-incense-ember" />
              <span className="vc-incense-smoke" />
            </>
          )}
        </span>
      </span>
      <span
        className={cn(
          'font-semibold',
          label === null ? 'text-ink-muted' : urgent ? 'text-warning' : 'text-brand-dark',
        )}
      >
        {label ?? 'Đã hết hạn nhận báo giá'}
      </span>
    </div>
  );
}
