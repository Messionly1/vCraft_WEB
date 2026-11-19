import type { Config } from 'tailwindcss';

// Design token của vCraft (NFR-18.1, design §17.1). Định nghĩa MỘT lần ở đây; mã giao diện chỉ dùng tên token.
// GIÁ TRỊ TẠM do khung đặt: Trí chốt bảng màu, font, bóng đổ ở TASK-MEDIA-01 và docs/05-ui-spec.md.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#8B5A2B', dark: '#5E3B1A', light: '#C49A6C' }, // tre già (tạm)
        accent: { DEFAULT: '#B22222', light: '#D9534F' }, // sơn son (tạm)
        paper: { DEFAULT: '#F7F1E3', dark: '#EDE3CC' }, // giấy dó (tạm)
        ink: { DEFAULT: '#2B2118', muted: '#6B5E50' }, // mực (tạm)
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        display: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
