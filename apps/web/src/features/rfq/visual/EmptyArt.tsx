// Nét vẽ mực cho trạng thái trống của sàn yêu cầu / báo giá (dùng qua prop `icon` của EmptyState).

export function FoldedFanArt() {
  return (
    <svg
      viewBox="0 0 64 64"
      width="64"
      height="64"
      aria-hidden="true"
      focusable="false"
      className="text-brand-light"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M32 56L25 10Q32 6 39 10Z" fill="#F2E6CF" />
        <path d="M32 56L29 9M32 56L32 8M32 56L35 9" />
        <circle cx="32" cy="54" r="3" fill="#3A2412" stroke="#D3AC72" />
        <path d="M40 46c6 1 10 4 12 8" stroke="#B3261E" strokeDasharray="2 3" />
      </g>
    </svg>
  );
}

export function EmptyEnvelopeArt() {
  return (
    <svg
      viewBox="0 0 64 64"
      width="64"
      height="64"
      aria-hidden="true"
      focusable="false"
      className="text-brand-light"
    >
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <rect x="8" y="20" width="48" height="32" rx="3" fill="#FCF9F2" />
        <path d="M8 22L32 6L56 22" fill="#F2E6CF" />
        <path d="M9 22L32 38L55 22" />
        <circle cx="32" cy="38" r="5" stroke="#B3261E" strokeDasharray="3 3" />
      </g>
    </svg>
  );
}
