import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../../../shared/ui';

/**
 * "Share this batch" (Web Share API, else copy the link) and "Save QR" (PNG of this page's URL).
 * `qrcode` is imported on click so the trace page bundle does not grow (NFR-01.2).
 */
export function ShareBar({
  code,
  title,
  extra,
}: {
  code: string;
  title: string;
  /** More actions after the two buttons (the share card). */
  extra?: ReactNode;
}) {
  const [message, setMessage] = useState('');
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function say(text: string) {
    setMessage(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(''), 3000);
  }

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch (error) {
        // Closing the share sheet is not a failure.
        if (error instanceof DOMException && error.name === 'AbortError') return;
        say('Không mở được bảng chia sẻ.');
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      say('Đã sao chép liên kết');
    } catch {
      say('Không sao chép được, hãy chép địa chỉ trên thanh trình duyệt.');
    }
  }

  async function saveQr() {
    try {
      const { default: QRCode } = await import('qrcode');
      const url = `${window.location.origin}/lo/${encodeURIComponent(code)}`;
      const dataUrl = await QRCode.toDataURL(url, {
        width: 768,
        margin: 2,
        errorCorrectionLevel: 'M',
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `vcraft-${code}.png`;
      link.click();
      say('Đã lưu mã QR');
    } catch {
      say('Không tạo được mã QR, vui lòng thử lại.');
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="secondary" onClick={() => void share()}>
        Chia sẻ lô này
      </Button>
      <Button type="button" variant="ghost" onClick={() => void saveQr()}>
        Lưu mã QR
      </Button>
      {extra}
      <p role="status" aria-live="polite" className="min-h-5 text-sm font-medium text-ink">
        {message}
      </p>
    </div>
  );
}
