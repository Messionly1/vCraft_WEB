import { useEffect, useState } from 'react';
import { useNavigation } from 'react-router-dom';
import { FanLoader } from '../ui/FanLoader';

// Thanh tiến trình mảnh ở mép trên khi đang chuyển trang (tải mã của route). Chỉ hiện nếu chờ
// quá 150 ms, để lần chuyển nhanh (đã tải trước) không nháy.
const SHOW_AFTER = 150;

export function NavigationProgress() {
  const busy = useNavigation().state !== 'idle';
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!busy) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), SHOW_AFTER);
    return () => window.clearTimeout(timer);
  }, [busy]);

  if (!visible) return null;
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-0 z-50">
      <span className="sr-only">Đang mở trang…</span>
      <div className="h-0.5 overflow-hidden bg-brand-100">
        <div className="vc-progress h-full w-1/3 bg-brand" />
      </div>
      <FanLoader size={20} className="absolute right-3 top-2 text-brand" />
    </div>
  );
}
