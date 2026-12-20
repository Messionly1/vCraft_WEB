// Phông nền cho năm chủ đề nghệ thuật của các khu (dải đầu trang). Toàn bộ là SVG tĩnh + CSS
// (transform / opacity), aria-hidden. Khung vẽ 1440 × 560, cắt kiểu "cover" theo khổ màn hình.
import { useMemo } from 'react';
import { eggshellChips, goldFlecks, seeded } from './random';

const BOX = '0 0 1440 560';

/* ── Sơn mài: đêm sơn then, trăng khảm vỏ trứng, núi dát vàng, cành mai son ─────────────── */
export function SonMaiBackdrop() {
  const chips = useMemo(() => eggshellChips(1060, 250, 170, 15, 7), []);
  const flecks = useMemo(() => goldFlecks(1440, 560, 70, 3), []);
  return (
    <svg
      viewBox={BOX}
      preserveAspectRatio="xMaxYMid slice"
      className="vc-th-art"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="vc-sm-bg" cx="72%" cy="38%" r="80%">
          <stop offset="0" stopColor="#4a130c" />
          <stop offset="0.45" stopColor="#24090a" />
          <stop offset="1" stopColor="#0c0403" />
        </radialGradient>
        <linearGradient id="vc-sm-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a5a1c" />
          <stop offset="0.35" stopColor="#f3d27a" />
          <stop offset="0.55" stopColor="#c8932f" />
          <stop offset="0.8" stopColor="#fbe7a6" />
          <stop offset="1" stopColor="#9c6a22" />
        </linearGradient>
        <radialGradient id="vc-sm-moonglow" cx="50%" cy="50%" r="50%">
          <stop offset="0.55" stopColor="#f3d27a" stopOpacity="0.28" />
          <stop offset="1" stopColor="#f3d27a" stopOpacity="0" />
        </radialGradient>
        <clipPath id="vc-sm-moon">
          <circle cx="1060" cy="250" r="170" />
        </clipPath>
      </defs>
      <rect width="1440" height="560" fill="url(#vc-sm-bg)" />
      {flecks.map((f, i) => (
        <rect
          key={i}
          x={f.x}
          y={f.y}
          width={f.s}
          height={f.s * 0.8}
          transform={`rotate(${f.a} ${f.x} ${f.y})`}
          fill="#e9b94f"
          opacity={f.o * 0.6}
        />
      ))}
      <circle cx="1060" cy="250" r="250" fill="url(#vc-sm-moonglow)" />
      <g clipPath="url(#vc-sm-moon)">
        <circle cx="1060" cy="250" r="170" fill="#2a120c" />
        <path d={chips[0]} fill="#f4ecd8" />
        <path d={chips[1]} fill="#e6d6b4" />
        <path d={chips[2]} fill="#fbf6ea" />
        <circle
          cx="1010"
          cy="200"
          r="190"
          fill="none"
          stroke="#2a120c"
          strokeOpacity="0.18"
          strokeWidth="60"
        />
      </g>
      <circle cx="1060" cy="250" r="171" fill="none" stroke="url(#vc-sm-gold)" strokeWidth="3" />
      {/* Núi dát vàng, ba lớp, lớp sau mờ dần */}
      <path
        d="M560 470 C 700 330 790 360 880 300 C 960 250 1020 330 1110 290 C 1210 245 1300 320 1440 280 L1440 560 L560 560Z"
        fill="url(#vc-sm-gold)"
        opacity="0.35"
      />
      <path
        d="M420 520 C 560 400 650 430 760 360 C 860 300 930 400 1040 360 C 1140 325 1240 400 1440 360 L1440 560 L420 560Z"
        fill="url(#vc-sm-gold)"
        opacity="0.7"
      />
      <path
        d="M420 520 C 560 400 650 430 760 360 C 860 300 930 400 1040 360 C 1140 325 1240 400 1440 360"
        fill="none"
        stroke="#fbe7a6"
        strokeWidth="2"
        opacity="0.8"
      />
      <path
        d="M300 560 C 470 470 590 500 720 450 C 860 400 990 480 1130 450 C 1260 425 1350 470 1440 450 L1440 560Z"
        fill="#150605"
      />
      {/* Cành mai son vắt qua trăng */}
      <g className="vc-th-sway" style={{ transformOrigin: '1440px 40px' }}>
        <path
          d="M1440 40 C 1330 70 1260 90 1190 150 C 1140 190 1090 200 1030 230 M1260 92 C 1250 130 1230 150 1200 170 M1150 185 C 1120 160 1100 150 1070 150"
          fill="none"
          stroke="#120504"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M1440 40 C 1330 70 1260 90 1190 150 C 1140 190 1090 200 1030 230"
          fill="none"
          stroke="#5a2a12"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.7"
        />
        {[
          [1030, 230, 13],
          [1070, 150, 11],
          [1200, 170, 12],
          [1190, 150, 9],
          [1260, 92, 10],
          [1330, 72, 12],
          [1120, 196, 9],
          [1100, 152, 7],
        ].map(([x, y, r], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse
                key={a}
                cx="0"
                cy={-r! * 0.55}
                rx={r! * 0.42}
                ry={r! * 0.6}
                transform={`rotate(${a})`}
                fill={i % 3 === 0 ? '#e9b94f' : '#c4362a'}
              />
            ))}
            <circle r={r! * 0.28} fill="#fbe7a6" />
          </g>
        ))}
      </g>
      {/* Viền khung vàng đôi */}
      <rect
        x="18"
        y="18"
        width="1404"
        height="524"
        fill="none"
        stroke="url(#vc-sm-gold)"
        strokeWidth="2"
        opacity="0.55"
      />
      <rect
        x="28"
        y="28"
        width="1384"
        height="504"
        fill="none"
        stroke="url(#vc-sm-gold)"
        strokeWidth="0.8"
        opacity="0.4"
      />
    </svg>
  );
}

/* ── Tranh lụa: lụa ngà, núi thủy mặc nhòe sương, khóm trúc, dấu son ────────────────────── */
export function LuaBackdrop() {
  return (
    <svg
      viewBox={BOX}
      preserveAspectRatio="xMaxYMid slice"
      className="vc-th-art"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="vc-lua-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#efe4cb" />
          <stop offset="1" stopColor="#f6efdf" />
        </linearGradient>
        <filter id="vc-lua-blur-far" x="-10%" y="-10%" width="120%" height="130%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id="vc-lua-blur-mid">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <linearGradient id="vc-lua-ink" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b4a45" />
          <stop offset="1" stopColor="#3b4a45" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="vc-lua-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#d9604b" stopOpacity="0.9" />
          <stop offset="1" stopColor="#d9604b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1440" height="560" fill="url(#vc-lua-bg)" />
      <circle cx="930" cy="150" r="46" fill="#c9503c" opacity="0.75" />
      <circle cx="930" cy="150" r="90" fill="url(#vc-lua-sun)" opacity="0.35" />
      <g filter="url(#vc-lua-blur-far)" opacity="0.28">
        <path
          d="M480 360 C 560 250 610 210 660 240 C 700 150 760 120 800 190 C 850 130 900 170 940 230 C 1000 180 1060 210 1110 280 C 1180 230 1260 250 1440 300 L1440 420 L480 420Z"
          fill="url(#vc-lua-ink)"
        />
      </g>
      <g filter="url(#vc-lua-blur-mid)" opacity="0.5">
        <path
          d="M600 420 C 680 330 720 300 770 330 C 820 250 880 240 920 310 C 960 270 1010 280 1050 330 C 1110 280 1190 300 1260 360 C 1320 330 1380 340 1440 370 L1440 470 L600 470Z"
          fill="url(#vc-lua-ink)"
        />
      </g>
      <path
        d="M560 560 C 620 520 660 500 700 480 C 790 400 830 380 880 410 C 930 350 990 360 1030 420 C 1080 390 1140 400 1190 450 C 1260 420 1340 430 1440 460 L1440 560 L560 560Z"
        fill="url(#vc-lua-ink)"
        opacity="0.75"
      />
      {/* Sương trôi ngang */}
      <g className="vc-th-mist" filter="url(#vc-lua-blur-far)">
        <ellipse cx="900" cy="330" rx="420" ry="34" fill="#f6efdf" opacity="0.85" />
        <ellipse cx="1250" cy="410" rx="360" ry="28" fill="#f6efdf" opacity="0.7" />
      </g>
      {/* Khóm trúc mực bên phải */}
      <g className="vc-th-sway" style={{ transformOrigin: '1380px 560px' }} fill="#24302c">
        {[
          [1340, 4],
          [1372, 5.5],
          [1404, 3.5],
        ].map(([x, w], i) => (
          <g key={i}>
            <rect x={x} y={i * 40 - 20} width={w} height={600} opacity={0.8 - i * 0.15} />
            {[60, 150, 240, 330, 420].map((y) => (
              <rect key={y} x={x! - 1.5} y={y + i * 20} width={w! + 3} height="2.5" opacity="0.9" />
            ))}
          </g>
        ))}
        {[
          [1342, 70, -30],
          [1342, 74, -60],
          [1374, 160, -20],
          [1374, 166, 210],
          [1406, 250, 200],
          [1342, 300, -40],
          [1374, 340, 220],
          [1406, 120, 190],
        ].map(([x, y, a], i) => (
          <path
            key={i}
            d="M0 0 C 18 -6 44 -6 70 0 C 44 6 18 6 0 0Z"
            transform={`translate(${x} ${y}) rotate(${a})`}
            opacity="0.85"
          />
        ))}
      </g>
    </svg>
  );
}

/* ── Hội làng: đỏ cờ hội, mặt trống đồng xoay chậm, dây cờ đuôi nheo bay ───────────────── */
const PENNANT = ['#f2b705', '#24477a', '#2f6b3a', '#fcf9f2', '#e35d4f'];
export function HoiLangBackdrop() {
  const flags = (y0: number, sag: number, count: number, offset: number) =>
    Array.from({ length: count }, (_, i) => {
      const t = (i + 0.5) / count;
      const x = t * 1440;
      const y = y0 + sag * 4 * t * (1 - t);
      return { x, y, color: PENNANT[(i + offset) % PENNANT.length]!, i };
    });
  return (
    <svg
      viewBox={BOX}
      preserveAspectRatio="xMaxYMid slice"
      className="vc-th-art"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="vc-hl-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7d1410" />
          <stop offset="0.55" stopColor="#ad2419" />
          <stop offset="1" stopColor="#c4362a" />
        </linearGradient>
      </defs>
      <rect width="1440" height="560" fill="url(#vc-hl-bg)" />
      {/* Mặt trống đồng */}
      <g transform="translate(1080 330)" opacity="0.32">
        <g className="vc-th-spin">
          {[40, 70, 120, 160, 230, 270, 330].map((r) => (
            <circle
              key={r}
              r={r}
              fill="none"
              stroke="#f6cf5a"
              strokeWidth={r === 120 || r === 270 ? 3 : 1.4}
            />
          ))}
          <path
            d={
              Array.from({ length: 14 }, (_, k) => {
                const a1 = (k / 14) * Math.PI * 2;
                const a2 = ((k + 0.5) / 14) * Math.PI * 2;
                return `${k ? 'L' : 'M'}${(40 * Math.sin(a1)).toFixed(1)} ${(-40 * Math.cos(a1)).toFixed(1)}L${(8 * Math.sin(a2)).toFixed(1)} ${(-8 * Math.cos(a2)).toFixed(1)}`;
              }).join('') + 'Z'
            }
            fill="#f6cf5a"
          />
          {Array.from({ length: 36 }, (_, k) => (
            <circle
              key={k}
              r="3"
              cx={95 * Math.sin((k / 36) * Math.PI * 2)}
              cy={-95 * Math.cos((k / 36) * Math.PI * 2)}
              fill="#f6cf5a"
            />
          ))}
          {/* Chim Lạc cách điệu trên vành */}
          {Array.from({ length: 12 }, (_, k) => (
            <path
              key={k}
              d="M-14 0 L0 -7 L18 -2 L30 -10 L22 2 L0 4Z"
              fill="#f6cf5a"
              transform={`rotate(${k * 30}) translate(0 -200)`}
            />
          ))}
          {Array.from({ length: 48 }, (_, k) => (
            <path
              key={k}
              d="M0 -6 L5 4 L-5 4Z"
              fill="#f6cf5a"
              transform={`rotate(${k * 7.5}) translate(0 -300)`}
            />
          ))}
        </g>
      </g>
      {/* Hai dây cờ đuôi nheo */}
      {[
        { y0: 26, sag: 60, count: 22, offset: 0 },
        { y0: 70, sag: 90, count: 18, offset: 2 },
      ].map((line, k) => (
        <g key={k}>
          <path
            d={`M0 ${line.y0} Q720 ${line.y0 + line.sag * 2} 1440 ${line.y0}`}
            fill="none"
            stroke="#3a2412"
            strokeWidth="1.6"
            opacity="0.7"
          />
          {flags(line.y0, line.sag, line.count, line.offset).map((f) => (
            <path
              key={f.i}
              d="M-16 0 L16 0 L0 44Z"
              transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)})`}
              fill={f.color}
              className="vc-th-flag"
              style={{ animationDelay: `${(f.i * 137) % 1300}ms` }}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

/* ── Đông Hồ: giấy điệp óng ánh, khung khắc gỗ, cá chép vượt sóng ───────────────────────── */
export function DongHoBackdrop() {
  const dots = useMemo(() => {
    const rand = seeded(11);
    return Array.from(
      { length: 160 },
      () => [rand() * 1440, rand() * 560, 0.6 + rand() * 1.4] as const,
    );
  }, []);
  const wave = (y: number, w: number) =>
    Array.from(
      { length: Math.ceil(1440 / w) + 1 },
      (_, i) => `M${i * w} ${y} a${w / 2} ${w / 2} 0 0 1 ${w} 0`,
    ).join('');
  return (
    <svg
      viewBox={BOX}
      preserveAspectRatio="xMaxYMid slice"
      className="vc-th-art"
      aria-hidden="true"
    >
      <rect width="1440" height="560" fill="#efdfbd" />
      {dots.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={i % 3 ? '#fff8e6' : '#d8c29a'} opacity="0.7" />
      ))}
      {/* Sóng nước kiểu khắc gỗ */}
      <g>
        <rect x="0" y="400" width="1440" height="160" fill="#3f7f7a" />
        {[400, 430, 460, 490, 520].map((y, k) => (
          <path
            key={y}
            d={wave(y, 44)}
            transform={`translate(${k % 2 ? -22 : 0} 0)`}
            fill="none"
            stroke="#1d1a16"
            strokeWidth="3"
          />
        ))}
        {[402, 432, 462, 492].map((y, k) => (
          <path
            key={y}
            d={wave(y + 6, 44)}
            transform={`translate(${k % 2 ? -22 : 0} 0)`}
            fill="none"
            stroke="#f3ead2"
            strokeWidth="1.4"
            opacity="0.8"
          />
        ))}
      </g>
      {/* Cá chép vượt vũ môn */}
      <g className="vc-th-leap" transform="translate(1030 250) rotate(-28)">
        <path
          d="M-120 0 C -80 -58 40 -62 110 -14 C 124 -4 124 4 110 14 C 40 62 -80 58 -120 0Z"
          fill="#e3a72f"
          stroke="#1d1a16"
          strokeWidth="5"
        />
        <path
          d="M-118 0 C -150 -40 -190 -50 -210 -44 C -186 -20 -186 20 -210 44 C -190 50 -150 40 -118 0Z"
          fill="#c0392b"
          stroke="#1d1a16"
          strokeWidth="5"
        />
        <path
          d="M-20 -48 C 0 -90 40 -96 60 -80 C 40 -66 20 -50 10 -44Z"
          fill="#c0392b"
          stroke="#1d1a16"
          strokeWidth="4"
        />
        {[-70, -40, -10, 20, 50].map((x) => (
          <g key={x}>
            <path d={`M${x} -30 a16 16 0 0 1 0 30`} fill="none" stroke="#1d1a16" strokeWidth="3" />
            <path
              d={`M${x + 15} -8 a16 16 0 0 1 0 30`}
              fill="none"
              stroke="#1d1a16"
              strokeWidth="3"
            />
          </g>
        ))}
        <circle cx="84" cy="-10" r="7" fill="#fff8e6" stroke="#1d1a16" strokeWidth="3" />
        <circle cx="86" cy="-10" r="3" fill="#1d1a16" />
        <path d="M112 8 C 140 20 150 40 140 58" fill="none" stroke="#1d1a16" strokeWidth="3" />
      </g>
      {/* Lá sen */}
      <g transform="translate(700 420)">
        <ellipse rx="90" ry="26" fill="#3f7f4f" stroke="#1d1a16" strokeWidth="4" />
        <path
          d="M0 0 L-80 -8 M0 0 L-40 -22 M0 0 L30 -22 M0 0 L78 -8"
          stroke="#1d1a16"
          strokeWidth="2.5"
        />
      </g>
      {/* Khung khắc gỗ: viền đen dày, góc tô màu */}
      <rect x="14" y="14" width="1412" height="532" fill="none" stroke="#1d1a16" strokeWidth="6" />
      <rect
        x="26"
        y="26"
        width="1388"
        height="508"
        fill="none"
        stroke="#1d1a16"
        strokeWidth="1.6"
      />
      {[
        [14, 14, '#c0392b'],
        [1398, 14, '#e3a72f'],
        [14, 518, '#3f7f4f'],
        [1398, 518, '#c0392b'],
      ].map(([x, y, c], i) => (
        <rect
          key={i}
          x={x as number}
          y={y as number}
          width="28"
          height="28"
          fill={c as string}
          stroke="#1d1a16"
          strokeWidth="4"
        />
      ))}
    </svg>
  );
}

/* ── Hoa đăng: đêm chàm, trăng rằm, hoa đăng trôi trên mặt nước ─────────────────────────── */
export function HoaDangBackdrop() {
  const stars = useMemo(() => {
    const rand = seeded(5);
    return Array.from(
      { length: 70 },
      () => [rand() * 1440, rand() * 330, 0.5 + rand() * 1.3, rand() * 4] as const,
    );
  }, []);
  const lanterns = [
    { x: 640, y: 420, s: 0.9, d: 0 },
    { x: 820, y: 450, s: 1.2, d: 1.3 },
    { x: 1010, y: 405, s: 0.8, d: 2.1 },
    { x: 1190, y: 455, s: 1.1, d: 0.6 },
    { x: 1340, y: 410, s: 0.75, d: 1.8 },
    { x: 500, y: 455, s: 0.65, d: 2.6 },
  ];
  return (
    <svg
      viewBox={BOX}
      preserveAspectRatio="xMaxYMid slice"
      className="vc-th-art"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="vc-hd-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a1330" />
          <stop offset="0.62" stopColor="#1c2f5c" />
          <stop offset="0.63" stopColor="#13234a" />
          <stop offset="1" stopColor="#0b1633" />
        </linearGradient>
        <radialGradient id="vc-hd-moon" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff6dc" />
          <stop offset="0.6" stopColor="#f6e3b0" />
          <stop offset="1" stopColor="#f6e3b0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="vc-hd-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffb54a" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ff8a3d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1440" height="560" fill="url(#vc-hd-sky)" />
      {stars.map(([x, y, r, d], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={r}
          fill="#fff6dc"
          className="vc-th-twinkle"
          style={{ animationDelay: `${d}s` }}
        />
      ))}
      <circle cx="1120" cy="120" r="120" fill="url(#vc-hd-moon)" opacity="0.35" />
      <circle cx="1120" cy="120" r="54" fill="#fbf0d0" />
      {/* Ánh trăng trên nước */}
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <rect
          key={k}
          x={1120 - 60 + k * 6}
          y={360 + k * 26}
          width={120 - k * 12}
          height="3"
          rx="1.5"
          fill="#fbf0d0"
          opacity={0.5 - k * 0.06}
          className="vc-th-ripple"
          style={{ animationDelay: `${k * 0.4}s` }}
        />
      ))}
      {/* Gợn nước */}
      {[380, 420, 460, 500, 540].map((y, k) => (
        <path
          key={y}
          d={`M0 ${y} Q 180 ${y - 6} 360 ${y} T 720 ${y} T 1080 ${y} T 1440 ${y}`}
          fill="none"
          stroke="#3a5a9a"
          strokeWidth="1.2"
          opacity={0.5 - k * 0.06}
          className="vc-th-ripple"
          style={{ animationDelay: `${k * 0.7}s` }}
        />
      ))}
      {/* Hoa đăng */}
      {lanterns.map((l, i) => (
        <g key={i} transform={`translate(${l.x} ${l.y}) scale(${l.s})`}>
          <g className="vc-th-bob" style={{ animationDelay: `${l.d}s` }}>
            <ellipse cx="0" cy="10" rx="70" ry="26" fill="url(#vc-hd-glow)" />
            <ellipse cx="0" cy="34" rx="26" ry="5" fill="#ffb54a" opacity="0.35" />
            <path
              d="M-26 10 C -30 -4 -18 -10 -12 -2 C -12 -20 -2 -26 0 -14 C 2 -26 12 -20 12 -2 C 18 -10 30 -4 26 10Z"
              fill="#f38ba8"
              stroke="#e8577a"
              strokeWidth="1"
            />
            <path d="M-14 8 C -16 -2 -8 -8 0 0 C 8 -8 16 -2 14 8Z" fill="#ffd1dc" />
            <rect x="-2" y="-8" width="4" height="10" rx="1" fill="#fff6dc" />
            <ellipse cx="0" cy="-10" rx="3" ry="5" fill="#ffd27a" className="vc-th-flame" />
            <path d="M-28 10 L28 10 C 24 16 -24 16 -28 10Z" fill="#3f7f4f" />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** Bàn xưởng: a wooden workbench with a bundle of slats, a knife, red thread, a seal and a note. */
export function XuongBackdrop() {
  const grain = useMemo(() => {
    const rand = seeded(41);
    return Array.from({ length: 46 }, (_, i) => {
      const y = 12 + i * 12 + rand() * 6;
      const wobble = 4 + rand() * 8;
      return `M0 ${y.toFixed(1)} C 360 ${(y - wobble).toFixed(1)} 1080 ${(y + wobble).toFixed(1)} 1440 ${y.toFixed(1)}`;
    });
  }, []);
  return (
    <svg
      viewBox={BOX}
      preserveAspectRatio="xMaxYMid slice"
      className="vc-th-art"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="vc-xuong-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a5a2b" />
          <stop offset="0.5" stopColor="#a06b36" />
          <stop offset="1" stopColor="#7a4c22" />
        </linearGradient>
      </defs>
      <rect width="1440" height="560" fill="url(#vc-xuong-wood)" />
      {grain.map((d, i) => (
        <path
          key={i}
          d={d}
          stroke="#5b3716"
          strokeWidth={i % 5 ? 0.8 : 1.6}
          opacity="0.35"
          fill="none"
        />
      ))}
      {[140, 280, 420].map((y) => (
        <path key={y} d={`M0 ${y} H1440`} stroke="#4a2c12" strokeWidth="3" opacity="0.6" />
      ))}
      {/* Đồ trên bàn, gom quanh giữa để dải mỏng vẫn thấy đủ. */}
      <g transform="translate(760 280) scale(0.55) translate(-760 -280)">
        {/* Bó nan tre */}
        <g transform="translate(700 210) rotate(-8)">
          {Array.from({ length: 14 }, (_, i) => (
            <rect
              key={i}
              x="0"
              y={i * 7}
              width="420"
              height="5"
              rx="2.5"
              fill={i % 3 ? '#e7cf9a' : '#d9bb7d'}
            />
          ))}
          <rect x="120" y="-6" width="16" height="108" fill="#b3261e" />
          <rect x="300" y="-6" width="16" height="108" fill="#b3261e" />
        </g>
        {/* Dao chuốt */}
        <g transform="translate(560 330) rotate(14)">
          <rect x="0" y="0" width="110" height="22" rx="8" fill="#3a220c" />
          <path
            d="M108 2 L250 6 Q 262 11 250 18 L108 20Z"
            fill="#c9cfd3"
            stroke="#6b757b"
            strokeWidth="2"
          />
        </g>
        {/* Cuộn chỉ đỏ */}
        <g transform="translate(1250 250)">
          <ellipse cx="0" cy="40" rx="40" ry="12" fill="#5b3716" />
          <rect x="-34" y="-30" width="68" height="70" fill="#c2281e" />
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M-34 ${-26 + i * 8} H34`} stroke="#8e1b14" strokeWidth="2" />
          ))}
          <ellipse cx="0" cy="-30" rx="40" ry="12" fill="#7a4c22" />
          <path d="M34 20 C 90 40 120 10 170 60" stroke="#c2281e" strokeWidth="3" fill="none" />
        </g>
        {/* Con dấu son */}
        <g transform="translate(1110 380)">
          <rect x="-26" y="-60" width="52" height="60" rx="8" fill="#5b3716" />
          <rect x="-34" y="0" width="68" height="18" rx="4" fill="#3a220c" />
          <rect
            x="40"
            y="-6"
            width="74"
            height="74"
            rx="6"
            fill="none"
            stroke="#b3261e"
            strokeWidth="5"
            opacity="0.8"
          />
          <path
            d="M54 12 h46 M54 30 h46 M54 48 h30"
            stroke="#b3261e"
            strokeWidth="5"
            opacity="0.8"
          />
        </g>
        {/* Giấy ghi đơn ghim trên bàn */}
        <g transform="translate(380 190) rotate(-5)">
          <rect width="170" height="150" fill="#f6ecd2" />
          <path
            d="M18 34 h120 M18 62 h134 M18 90 h96 M18 118 h120"
            stroke="#8a6a3a"
            strokeWidth="3"
            opacity="0.6"
          />
          <circle cx="85" cy="10" r="8" fill="#b3261e" />
        </g>
      </g>
    </svg>
  );
}

/**
 * Quầy buôn (khu mua sỉ): a merchant's counter on an indigo-dyed cloth, with a wooden abacus,
 * a bundle of folded fans tied for wholesale, an order slip under a red seal and a balance scale.
 * Static art: nothing here animates, so the strip costs nothing per frame.
 */
export function MuaSiBackdrop() {
  const weave = useMemo(() => {
    const rand = seeded(57);
    return Array.from({ length: 60 }, (_, i) => ({
      x: i * 24 + rand() * 6,
      o: 0.08 + rand() * 0.1,
    }));
  }, []);
  return (
    <svg
      viewBox={BOX}
      preserveAspectRatio="xMaxYMid slice"
      className="vc-th-art"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="vc-muasi-cloth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c2f4a" />
          <stop offset="0.5" stopColor="#24395a" />
          <stop offset="1" stopColor="#172742" />
        </linearGradient>
      </defs>
      <rect width="1440" height="560" fill="url(#vc-muasi-cloth)" />
      {weave.map((w, i) => (
        <path key={i} d={`M${w.x} 0 V560`} stroke="#9fb4d6" strokeWidth="1" opacity={w.o} />
      ))}
      {/* Viền khăn chàm: hai đường chỉ trắng ngà và hàng hoa văn trám */}
      {[226, 334].map((y) => (
        <g key={y}>
          <path d={`M0 ${y} H1440`} stroke="#e9dcc0" strokeWidth="2" opacity="0.55" />
          {Array.from({ length: 48 }, (_, i) => (
            <path
              key={i}
              d={`M${i * 30 + 6} ${y + (y < 300 ? 8 : -8)} l6 -5 l6 5 l-6 5Z`}
              fill="#e9dcc0"
              opacity="0.35"
            />
          ))}
        </g>
      ))}
      <g transform="translate(760 280) scale(0.55) translate(-760 -280)">
        {/* Bàn tính gỗ */}
        <g transform="translate(330 205) rotate(-4)">
          <rect width="300" height="150" rx="10" fill="#6b3f1c" />
          <rect x="12" y="12" width="276" height="126" rx="4" fill="#2a1a0c" />
          <rect x="12" y="52" width="276" height="8" fill="#6b3f1c" />
          {Array.from({ length: 9 }, (_, c) => {
            const x = 32 + c * 30;
            const up = c % 3 === 1;
            return (
              <g key={c}>
                <path d={`M${x} 14 V136`} stroke="#c9a66b" strokeWidth="2" />
                <ellipse cx={x} cy={up ? 44 : 28} rx="11" ry="7" fill="#b3261e" />
                {[0, 1, 2, 3].map((b) => (
                  <ellipse
                    key={b}
                    cx={x}
                    cy={(c + b) % 4 === 0 ? 72 + b * 15 : 82 + b * 15}
                    rx="11"
                    ry="7"
                    fill={b % 2 ? '#d9bb7d' : '#e7cf9a'}
                  />
                ))}
              </g>
            );
          })}
        </g>
        {/* Bó quạt xếp buộc dây đỏ, giao sỉ */}
        <g transform="translate(720 220)">
          {[0, 1, 2, 3, 4].map((i) => (
            <g
              key={i}
              transform={`translate(${i * 34} ${i % 2 ? 6 : 0}) rotate(${-6 + i * 3} 20 120)`}
            >
              <path
                d="M8 0 L32 0 L28 150 L12 150Z"
                fill={['#f6ecd2', '#e7cf9a', '#c2281e', '#f6ecd2', '#d9bb7d'][i]}
              />
              <path d="M20 4 V146" stroke="#8a6a3a" strokeWidth="1.5" opacity="0.5" />
              <circle cx="20" cy="140" r="4" fill="#3a220c" />
            </g>
          ))}
          <rect x="-6" y="70" width="186" height="12" rx="3" fill="#b3261e" />
          <path d="M170 76 C 210 60 220 110 250 96" stroke="#b3261e" strokeWidth="4" fill="none" />
        </g>
        {/* Phiếu đặt hàng có dấu son */}
        <g transform="translate(1010 200) rotate(5)">
          <rect width="170" height="190" fill="#f6ecd2" />
          <path
            d="M20 40 h120 M20 70 h130 M20 100 h90 M20 130 h120"
            stroke="#8a6a3a"
            strokeWidth="3"
            opacity="0.55"
          />
          <rect
            x="96"
            y="132"
            width="54"
            height="44"
            rx="4"
            fill="none"
            stroke="#b3261e"
            strokeWidth="4"
            opacity="0.85"
          />
          <path d="M106 146 h34 M106 160 h24" stroke="#b3261e" strokeWidth="4" opacity="0.85" />
        </g>
        {/* Cân đòn: cán, quả cân và đĩa */}
        <g transform="translate(1230 210)">
          <path d="M-20 40 L190 18" stroke="#c9a66b" strokeWidth="7" strokeLinecap="round" />
          <path d="M40 34 V-10" stroke="#3a220c" strokeWidth="3" />
          <path d="M0 38 L-30 110 M0 38 L30 110" stroke="#3a220c" strokeWidth="2" />
          <ellipse cx="0" cy="112" rx="40" ry="9" fill="#c9a66b" />
          <path d="M150 22 V60" stroke="#3a220c" strokeWidth="2" />
          <rect x="138" y="60" width="24" height="30" rx="6" fill="#6b757b" />
        </g>
      </g>
    </svg>
  );
}

/**
 * Đình làng (khu quản trị): a lacquered beam of the communal house with a gilded key-fret
 * (hồi văn) band, a horizontal plaque in the middle and two vermilion seals. Static art, like
 * MuaSiBackdrop.
 */
export function DinhBackdrop() {
  // Một mắt hồi văn: xoắn vuông 36 × 36, nối mắt sau bằng đường đáy.
  const frets = Array.from({ length: 40 }, (_, i) => {
    const x = i * 40 - 20;
    return `M${x} 298 V262 H${x + 32} V290 H${x + 8} V270 H${x + 24} V282 H${x + 16} M${x} 298 H${x + 40}`;
  });
  return (
    <svg
      viewBox={BOX}
      preserveAspectRatio="xMidYMid slice"
      className="vc-th-art"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="vc-dinh-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a120e" />
          <stop offset="0.5" stopColor="#6e1c14" />
          <stop offset="1" stopColor="#3e0f0b" />
        </linearGradient>
        <linearGradient id="vc-dinh-gold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c99a3e" />
          <stop offset="0.5" stopColor="#f3d27a" />
          <stop offset="1" stopColor="#c99a3e" />
        </linearGradient>
      </defs>
      <rect width="1440" height="560" fill="url(#vc-dinh-beam)" />
      {/* Hai đường chỉ vàng của xà đình */}
      <path
        d="M0 236 H1440 M0 324 H1440"
        stroke="url(#vc-dinh-gold)"
        strokeWidth="3"
        opacity="0.85"
      />
      <path d="M0 244 H1440 M0 316 H1440" stroke="#c99a3e" strokeWidth="1" opacity="0.45" />
      <path
        d={frets.join(' ')}
        fill="none"
        stroke="#e9b94f"
        strokeWidth="2.5"
        strokeLinejoin="miter"
        opacity="0.5"
      />
      {/* Hoành phi giữa xà: nền sơn then, viền thếp vàng, chữ vàng */}
      <g transform="translate(720 280)">
        <rect
          x="-250"
          y="-46"
          width="500"
          height="92"
          rx="6"
          fill="#2a0806"
          stroke="url(#vc-dinh-gold)"
          strokeWidth="5"
        />
        <rect
          x="-238"
          y="-35"
          width="476"
          height="70"
          rx="3"
          fill="none"
          stroke="#c99a3e"
          strokeWidth="1.5"
          opacity="0.7"
        />
        <text
          x="0"
          y="11"
          textAnchor="middle"
          fontFamily="Lora, Georgia, serif"
          fontSize="25"
          fontWeight="600"
          letterSpacing="3"
          fill="#f3d27a"
        >
          LÀNG QUẠT CHÀNG SƠN
        </text>
      </g>
      {/* Hai triện son, nền xà che hồi văn phía sau */}
      {[
        { x: 290, r: -6 },
        { x: 1150, r: 5 },
      ].map((seal) => (
        <g key={seal.x} transform={`translate(${seal.x} 280) rotate(${seal.r})`}>
          <rect x="-44" y="-44" width="88" height="88" fill="#5a160f" />
          <rect
            x="-34"
            y="-34"
            width="68"
            height="68"
            rx="6"
            fill="none"
            stroke="#e0452f"
            strokeWidth="5"
          />
          <path
            d="M-20 -16 h40 M-20 0 h40 M-20 16 h26 M0 -16 V22"
            stroke="#e0452f"
            strokeWidth="5"
          />
        </g>
      ))}
    </svg>
  );
}
