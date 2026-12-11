import { SHOT_LABEL, shotGuideFor, type ShotKind } from './shotGuide';

// Viewfinder sketch + one tip for the chosen stage, beside the photo uploader. Only advice: the
// form never blocks on it, and photos still come from the normal file picker (no camera stream).

const ink = '#6E4622';

function Sketch({ kind }: { kind: ShotKind }) {
  if (kind === 'wide') {
    return (
      <g stroke={ink} strokeWidth="1.4" fill="none" strokeLinecap="round">
        <line x1="6" y1="53" x2="114" y2="53" strokeOpacity="0.5" />
        {[18, 39, 60, 81, 102].map((x, i) => (
          <g key={x} transform={`translate(${x} ${51 - (i % 2) * 2})`}>
            <path d="M-9 0A9 9 0 0 1 9 0Z" fill="#F2E6CF" />
            <line x1="0" y1="0" x2="0" y2="7" />
          </g>
        ))}
      </g>
    );
  }
  if (kind === 'hands') {
    return (
      <g stroke={ink} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <line x1="14" y1="40" x2="106" y2="40" strokeWidth="2.4" />
        <path d="M22 78 C24 60 34 46 44 42 L50 40 L48 47 C42 50 38 60 38 78Z" fill="#F2E6CF" />
        <path d="M98 78 C96 60 86 46 76 42 L70 40 L72 47 C78 50 82 60 82 78Z" fill="#F2E6CF" />
      </g>
    );
  }
  return (
    <g stroke={ink} strokeWidth="1.4" fill="none">
      <circle cx="80" cy="27" r="17" fill="#F2E6CF" />
      <path
        d="M68 27c4-6 8-6 12 0s8 6 12 0M68 33c4-6 8-6 12 0s8 6 12 0M70 21c4-5 7-5 10 0s7 5 10 0"
        strokeOpacity="0.8"
      />
      <line x1="92" y1="39" x2="104" y2="51" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  );
}

export function ShotGuidePanel({ stageName }: { stageName?: string }) {
  const guide = shotGuideFor(stageName);
  return (
    <aside
      aria-label="Gợi ý chụp ảnh"
      className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 rounded-card border border-paper-edge bg-paper-light p-3"
    >
      <svg
        viewBox="0 0 120 80"
        className="h-auto w-full rounded-control bg-paper-dark"
        aria-hidden="true"
      >
        {/* thirds grid */}
        <g stroke="#9C8E7D" strokeOpacity="0.45" strokeDasharray="2 3">
          <line x1="40" y1="0" x2="40" y2="80" />
          <line x1="80" y1="0" x2="80" y2="80" />
          <line x1="0" y1="26.7" x2="120" y2="26.7" />
          <line x1="0" y1="53.3" x2="120" y2="53.3" />
        </g>
        <Sketch kind={guide.kind} />
        {/* viewfinder corners */}
        <g stroke="#B3261E" strokeWidth="2" fill="none">
          <path d="M4 14V4h10M106 4h10v10M116 66v10h-10M14 76H4V66" />
        </g>
      </svg>
      <div className="grid gap-1 text-sm">
        <p className="font-semibold text-ink">Khung ngắm: {SHOT_LABEL[guide.kind]}</p>
        <p className="text-ink-muted">{guide.tip}</p>
        <p className="text-ink-muted">
          Chụp ngang, chỗ đủ sáng; ảnh đầu tiên hiện trước trên trang truy xuất QR.
        </p>
      </div>
    </aside>
  );
}
