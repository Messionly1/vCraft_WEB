/** Ghép class Tailwind, bỏ giá trị rỗng / false (không thêm thư viện clsx) */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
