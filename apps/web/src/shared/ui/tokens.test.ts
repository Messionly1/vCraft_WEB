// Kiểm tương phản WCAG của các cặp chữ / nền thật sự dùng trong shared/ui (NFR-14: ≥ 4,5:1 cho chữ thường).
// Đổi màu trong tailwind.config.ts mà làm tụt tương phản thì test đỏ.
import { describe, expect, it } from 'vitest';
import config from '../../../tailwind.config';

type Shades = Record<string, string>;
const colors = config.theme.extend.colors as unknown as Record<string, Shades>;

function color(token: string): string {
  const [group, shade = 'DEFAULT'] = token.split('-');
  const value = colors[group!]?.[shade];
  if (!value) throw new Error(`Không có token màu ${token}`);
  return value;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(fg: string, bg: string): number {
  const [a, b] = [luminance(color(fg)), luminance(color(bg))].sort((x, y) => y - x);
  return (a! + 0.05) / (b! + 0.05);
}

// [chữ, nền, nơi dùng]
const PAIRS: [string, string, string][] = [
  ['ink', 'paper', 'chữ chính trên nền trang'],
  ['ink-muted', 'paper', 'chữ phụ trên nền trang'],
  ['ink-muted', 'paper-light', 'chữ phụ trong thẻ, gợi ý của FormField'],
  ['ink-muted', 'paper-dark', 'nhãn trạng thái neutral'],
  ['paper-light', 'brand', 'nút primary'],
  ['paper-light', 'brand-dark', 'nút primary khi rê chuột'],
  ['brand', 'paper-light', 'nút secondary, liên kết'],
  ['brand', 'brand-50', 'nút ghost khi rê chuột'],
  ['paper-light', 'accent', 'nút danger'],
  ['accent', 'paper', 'liên kết đang chọn trên thanh điều hướng'],
  ['cham', 'paper', 'chữ nhấn xanh chàm trên nền trang'],
  ['cham', 'paper-light', 'chữ nhấn xanh chàm trong thẻ'],
  ['paper-light', 'cham', 'nút / nhãn nền chàm'],
  ['danger', 'paper-light', 'lỗi tại trường'],
  ['danger', 'danger-soft', 'ErrorBanner, nhãn danger'],
  ['success', 'success-soft', 'nhãn success'],
  ['warning', 'warning-soft', 'nhãn warning'],
  ['info', 'info-soft', 'nhãn info'],
  ['brand-800', 'brand-100', 'nhãn brand'],
];

describe('token màu', () => {
  it.each(PAIRS)('%s trên %s (%s) đạt ≥ 4,5:1', (fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  // Thành phần không phải chữ (WCAG 1.4.11): ≥ 3:1 so với nền liền kề
  it.each([
    ['brand-700', 'paper', 'vòng focus bàn phím trên nền trang'],
    ['brand-700', 'paper-light', 'vòng focus trên thẻ, ô nhập'],
    ['ink-faint', 'paper-light', 'viền ô nhập'],
  ])('%s trên %s (%s) đạt ≥ 3:1', (fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(3);
  });
});
