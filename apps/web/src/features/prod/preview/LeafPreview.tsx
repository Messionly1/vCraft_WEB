import { useEffect, useState, type CSSProperties } from 'react';
import type { Schemas } from '../../../shared/api/client';
import { formatVnd } from '../../../shared/lib/format';
import { FanLeaf } from '../wall/FanWall';
import { FAN_CLIP, LEAF, leafTop } from '../wall/fanShape';
import { loadSwatch, type Swatch } from '../wall/swatch';
import { colourGroup } from './colourGroup';

// "Lá quạt thử" (SCR-23): the cover photo as it will hang on the fan wall (SCR-04), updated while
// the artisan types and uploads, with the colour group it lands in under "Xếp theo màu". The
// colour is read in the browser exactly like the wall does, so what is shown here is what buyers see.

// Same variables the wall sets, so the leaf is cut and strung exactly as it hangs there.
const leafStyle = {
  '--fan-clip': FAN_CLIP,
  '--tie': `${(leafTop() * LEAF.aspect).toFixed(2)}%`,
  '--drop': '12px',
} as CSSProperties;

export function LeafPreview({
  cover,
  name,
  referencePrice,
  isPublic,
}: {
  cover?: Schemas['ImageRef'];
  name: string;
  referencePrice?: number;
  isPublic: boolean;
}) {
  const url = cover?.urls.thumb;
  const [swatch, setSwatch] = useState<{ url: string; value: Swatch | null }>();
  useEffect(() => {
    if (!url) return;
    let live = true;
    void loadSwatch(url).then((value) => live && setSwatch({ url, value }));
    return () => {
      live = false;
    };
  }, [url]);
  const colour = swatch && swatch.url === url ? swatch.value : undefined;
  const group = colour === undefined ? undefined : colourGroup(colour);
  return (
    <section
      aria-label="Xem trước trên Tường quạt"
      className="grid gap-3 rounded-card border border-paper-edge bg-paper-dark/60 p-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-base font-semibold">Lá quạt thử</h3>
        <span className="text-xs text-ink-muted">Như trên Tường quạt</span>
      </div>
      <div className="relative mx-auto mt-3 w-full max-w-56" style={leafStyle}>
        <FanLeaf image={cover} alt={name || 'Ảnh bìa sản phẩm'} />
      </div>
      <div className="mx-auto grid w-full max-w-56 justify-items-center gap-0.5 rounded-control bg-paper-light px-3 py-2 text-center shadow-card">
        <p className="line-clamp-2 break-words text-sm font-semibold">
          {name.trim() || 'Tên sản phẩm'}
        </p>
        <p className="text-xs text-ink-muted">
          {referencePrice ? `Tham khảo ${formatVnd(referencePrice)}` : 'Chưa có giá tham khảo'}
        </p>
      </div>
      <ul className="grid gap-1 text-sm text-ink-muted">
        <li>
          {cover
            ? 'Ảnh đầu tiên là ảnh bìa; kéo ảnh khác lên đầu để đổi.'
            : 'Tải ảnh lên để xem sản phẩm treo trên tường quạt.'}
        </li>
        {cover && (
          <li className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-4 w-4 flex-none rounded-pill border border-paper-edge"
              style={{ background: colour?.css ?? 'transparent' }}
            />
            {group
              ? `Khi xếp theo màu, quạt nằm ở nhóm ${group}.`
              : colour === null
                ? 'Chưa đọc được màu của ảnh này.'
                : 'Đang đọc màu ảnh…'}
          </li>
        )}
        {!isPublic && <li>Sản phẩm chỉ lên tường khi ở trạng thái Công khai.</li>}
      </ul>
    </section>
  );
}
