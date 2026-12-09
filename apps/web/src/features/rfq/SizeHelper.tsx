// Ước lượng cỡ quạt trong form yêu cầu báo giá: kéo thanh trượt, so với bàn tay, rồi ghi một dòng
// vào mô tả. Hợp đồng RFQ không có trường kích thước nên thông tin đi theo mô tả.
import { useState } from 'react';
import { Button } from '../../shared/ui';
import { SizePreview } from '../prod/fanViewer/SizePreview';
import {
  SIZE_MAX,
  SIZE_MIN,
  parseLengthCm,
  sizeSentence,
  withSizeSentence,
} from '../prod/fanViewer/size';

export function SizeHelper({
  description,
  referenceDimensions,
  onApply,
}: {
  description: string;
  referenceDimensions?: string;
  onApply: (description: string) => void;
}) {
  const [cm, setCm] = useState(() => {
    const written = /dài khoảng (\d+) cm khi gấp/.exec(description);
    const start = written ? Number(written[1]) : (parseLengthCm(referenceDimensions) ?? 25);
    return Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round(start)));
  });
  const applied = description.includes(sizeSentence(cm));

  return (
    <details className="group rounded-control border border-paper-edge bg-paper-light">
      <summary className="flex min-h-touch cursor-pointer items-center px-3 text-sm font-medium">
        Ước lượng cỡ quạt so với bàn tay
        <span className="ml-auto text-ink-muted group-open:hidden">Mở</span>
      </summary>
      <div className="grid gap-3 border-t border-paper-edge p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center">
        <SizePreview lengthCm={cm} className="grid gap-1" />
        <div className="grid gap-3">
          <label className="grid gap-1 text-sm">
            <span className="flex justify-between">
              <span className="font-medium">Chiều dài khi gấp</span>
              <span className="tabular-nums text-ink-muted">{cm} cm</span>
            </span>
            <input
              type="range"
              min={SIZE_MIN}
              max={SIZE_MAX}
              value={cm}
              onChange={(event) => setCm(Number(event.target.value))}
              className="min-h-touch w-full accent-brand"
            />
          </label>
          <Button
            type="button"
            variant="secondary"
            disabled={applied}
            onClick={() => onApply(withSizeSentence(description, cm))}
          >
            {applied ? 'Đã ghi vào mô tả' : 'Ghi kích thước vào mô tả'}
          </Button>
        </div>
      </div>
    </details>
  );
}
