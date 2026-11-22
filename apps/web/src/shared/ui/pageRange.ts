// Logic phân trang thuần (không React) để test được. PageMeta theo openapi.yaml: { page, pageSize, total }.

export type PageItem = number | 'gap';

/** Tổng số trang; luôn ≥ 1 để danh sách rỗng vẫn có "trang 1" */
export function totalPages(total: number, pageSize: number): number {
  if (pageSize <= 0) return 1;
  return Math.max(1, Math.ceil(total / pageSize));
}

/**
 * Dãy nút trang hiển thị: luôn có trang đầu, trang cuối, trang hiện tại và `siblings` trang hai bên;
 * khoảng bị lược thay bằng 'gap'. Số phần tử không đổi khi chuyển trang (thanh phân trang không nhảy).
 *   pageRange(6, 12) → [1, 'gap', 5, 6, 7, 'gap', 12]
 */
export function pageRange(current: number, pages: number, siblings = 1): PageItem[] {
  const slots = siblings * 2 + 5; // đầu, cuối, hiện tại, 2 gap
  if (pages <= slots) return Array.from({ length: pages }, (_, i) => i + 1);

  const page = Math.min(Math.max(current, 1), pages);
  const left = Math.max(page - siblings, 2);
  const right = Math.min(page + siblings, pages - 1);
  const showLeftGap = left > 3;
  const showRightGap = right < pages - 2;

  if (!showLeftGap) {
    const head = Array.from({ length: slots - 2 }, (_, i) => i + 1);
    return [...head, 'gap', pages];
  }
  if (!showRightGap) {
    const tail = Array.from({ length: slots - 2 }, (_, i) => pages - (slots - 3) + i);
    return [1, 'gap', ...tail];
  }
  const middle = Array.from({ length: right - left + 1 }, (_, i) => left + i);
  return [1, 'gap', ...middle, 'gap', pages];
}

/** Đọc ?page= từ URL; giá trị sai hoặc thiếu → 1 (NFR-19.3: dán URL vẫn ra đúng trang) */
export function parsePageParam(value: string | null): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}
