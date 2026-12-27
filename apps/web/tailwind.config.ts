import type { Config } from 'tailwindcss';

// Design token của vCraft (NFR-18.1, design §17.1, docs/05-ui-spec.md §2). Định nghĩa MỘT lần ở đây;
// mã giao diện chỉ dùng tên token (bg-brand, text-ink-muted, rounded-card…), không ghi mã màu trực tiếp.
// Cảm hứng từ chất liệu quạt Chàng Sơn: tre (brand), sơn son (accent), giấy dó (paper), mực (ink).
// Tỉ lệ tương phản đã kiểm (WCAG AA ≥ 4,5:1, NFR-14): xem bảng ở 05-ui-spec.md §2.1.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Tre già: màu chủ đạo (nút chính, liên kết, tiêu đề)
        brand: {
          50: '#FAF5EC',
          100: '#F2E6CF',
          200: '#E4CBA0',
          300: '#D3AC72',
          400: '#C1904F',
          500: '#A8733A',
          600: '#8B5A2B',
          700: '#6E4622',
          800: '#523419',
          900: '#3A2412',
          DEFAULT: '#8B5A2B',
          dark: '#6E4622',
          light: '#D3AC72',
        },
        // Sơn son: màu nhấn (điểm nhấn, trạng thái đang chọn, nút "nguy hiểm")
        accent: {
          50: '#FDF0EE',
          100: '#F9D9D5',
          DEFAULT: '#B3261E',
          dark: '#8C1C16',
          light: '#E35D4F',
        },
        // Giấy dó: nền
        paper: {
          light: '#FCF9F2', // nền thẻ, ô nhập
          DEFAULT: '#F7F1E3', // nền trang
          dark: '#EDE3CC', // nền khối phụ, nhãn trung tính
          edge: '#DCCBA8', // đường viền
        },
        // Mực: chữ
        ink: {
          DEFAULT: '#2B2118', // chữ chính
          muted: '#6B5E50', // chữ phụ (vẫn ≥ 4,5:1 trên paper / paper-dark)
          faint: '#9C8E7D', // CHỈ dùng cho viền, biểu tượng trang trí; không dùng cho chữ
        },
        // Xanh chàm: màu nhấn thứ hai (mực chàm nhuộm vải, nét bút vẽ tay), dùng tiết chế cạnh sơn son
        cham: {
          DEFAULT: '#24477A',
          dark: '#1A3358',
          soft: '#E4EAF3',
        },
        // Màu trạng thái (StatusBadge, ErrorBanner, thông báo). fg dùng cho chữ, soft cho nền
        success: { DEFAULT: '#2F6B3A', soft: '#E6F1E4' },
        warning: { DEFAULT: '#8A5A00', soft: '#FBF0D5' },
        danger: { DEFAULT: '#A6231B', soft: '#FBE9E7' },
        info: { DEFAULT: '#2E5A88', soft: '#E5EEF7' },
      },
      fontFamily: {
        // Be Vietnam Pro: chữ thân, thiết kế cho tiếng Việt. Lora: tiêu đề, nét thư pháp cổ điển.
        // Hai font "Fallback" (index.css) giữ bề rộng chữ lúc Be Vietnam Pro chưa tải xong.
        sans: [
          '"Be Vietnam Pro"',
          '"Be Vietnam Pro Fallback"',
          '"Be Vietnam Pro Fallback Roboto"',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        display: ['Lora', 'Georgia', '"Times New Roman"', 'serif'],
      },
      borderRadius: {
        control: '0.5rem', // nút, ô nhập
        card: '0.75rem', // thẻ, khung ảnh
        pill: '9999px', // nhãn trạng thái
      },
      boxShadow: {
        // Giấy đặt trên bàn: mép trên bắt sáng, bóng ấm sát mép và một quầng mềm hơi lệch xuống.
        card: 'inset 0 1px 0 rgb(255 255 255 / 0.55), 0 1px 1px rgb(60 40 20 / 0.07), 0 4px 12px -4px rgb(60 40 20 / 0.12)',
        raised: '0 4px 12px rgb(43 33 24 / 0.10), 0 12px 32px rgb(43 33 24 / 0.08)',
        focus: '0 0 0 2px #6E4622', // brand-700 đặc, vòng focus của ô nhập (≥ 3:1, WCAG 1.4.11)
      },
      minHeight: {
        touch: '2.75rem', // 44 px: vùng chạm tối thiểu (NFR-14)
      },
      minWidth: {
        touch: '2.75rem',
      },
      maxWidth: {
        page: '72rem', // khung nội dung (1.152 px)
      },
      transitionDuration: {
        fast: '150ms',
        base: '200ms',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config;
