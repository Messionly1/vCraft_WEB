// Ảnh làng quạt thật cạnh form đăng nhập, nhìn qua cổng làng có hai cánh cửa mở ra; trên điện thoại thu lại thành dải ảnh phía trên form.
import village from '../assets/village.webp';
import './gate.css';

/** Curved tiled roof of the gate, gold ridge and upturned eaves, with the village plaque. */
function GateRoof() {
  return (
    <svg
      viewBox="0 0 600 120"
      preserveAspectRatio="none"
      className="vc-gate-roof"
      aria-hidden="true"
    >
      <path
        d="M-10 96 Q 30 92 52 70 Q 300 100 548 70 Q 570 92 610 96 L 610 120 L -10 120Z"
        fill="#2b0f0a"
      />
      <path
        d="M10 82 Q 40 80 60 58 Q 300 88 540 58 Q 560 80 590 82 L 560 92 Q 300 110 40 92Z"
        fill="#5b1a12"
      />
      {Array.from({ length: 22 }, (_, i) => (
        <path
          key={i}
          d={`M${60 + i * 22} ${66 + Math.abs(i - 10.5) * -0.6} v24`}
          stroke="#3a120c"
          strokeWidth="3"
        />
      ))}
      <path
        d="M10 82 Q 40 80 60 58 Q 300 88 540 58 Q 560 80 590 82"
        fill="none"
        stroke="#e9b94f"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M60 58 q -6 -16 6 -26 M540 58 q 6 -16 -6 -26"
        stroke="#e9b94f"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <rect
        x="230"
        y="92"
        width="140"
        height="28"
        rx="3"
        fill="#b3261e"
        stroke="#e9b94f"
        strokeWidth="2"
      />
      <text
        x="300"
        y="112"
        textAnchor="middle"
        fontFamily="Lora, Georgia, serif"
        fontWeight="700"
        fontSize="16"
        letterSpacing="4"
        fill="#f6cf5a"
      >
        CHÀNG SƠN
      </text>
    </svg>
  );
}

export function VillagePhoto() {
  return (
    <div
      aria-hidden="true"
      className="vc-gate relative hidden min-h-[34rem] overflow-hidden rounded-card bg-ink shadow-raised md:block"
    >
      <img
        src={village}
        alt=""
        width={1200}
        height={801}
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-[30%_50%]"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent px-12 pb-12 pt-20">
        <p className="font-display text-3xl font-semibold leading-tight text-paper-light lg:text-4xl">
          Mời vào làng quạt
        </p>
        <p className="mt-2 max-w-xs text-sm text-paper-light/90">
          Hơn trăm năm nan tre, giấy dó và màu son, nay đón khách mua sỉ.
        </p>
      </div>
      {/* Cổng làng: hai cánh cửa gỗ mở vào trong, lộ ra làng phía sau. */}
      <div className="vc-gate-doors">
        <span className="vc-gate-door is-left" />
        <span className="vc-gate-door is-right" />
      </div>
      <span className="vc-gate-pillar is-left">Nan tre chuốt mỏng nên hồn quạt</span>
      <span className="vc-gate-pillar is-right">Giấy dó in son giữ nếp làng</span>
      <GateRoof />
      <p className="absolute bottom-3 right-14 rounded-pill bg-ink/70 px-3 py-1 text-xs text-paper-light">
        Ảnh: Quạt Chàng Sơn (quatchangson.vn)
      </p>
    </div>
  );
}

/** Mobile: a short photo banner above the form. */
export function VillageBanner() {
  return (
    <div aria-hidden="true" className="relative -mx-4 mb-6 h-32 overflow-hidden md:hidden">
      <img
        src={village}
        alt=""
        width={1200}
        height={801}
        decoding="async"
        className="h-full w-full object-cover object-[30%_45%]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-paper to-transparent" />
    </div>
  );
}
