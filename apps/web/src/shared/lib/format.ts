// Định dạng và chuyển đổi nhập liệu theo NFR-13, NFR-20.2 (design §17.3).
const TZ = 'Asia/Ho_Chi_Minh';

/** Return today's calendar date in Vietnam, including the UTC day boundary. */
export function vietnamToday(now = new Date()): string {
  return new Date(now.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** 12000 → "12.000 đ" */
export function formatVnd(amount: number): string {
  return `${formatThousands(amount)} đ`;
}

/** 5000 → "5.000" (phân cách hàng nghìn bằng dấu chấm) */
export function formatThousands(n: number): string {
  return Math.trunc(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Ô nhập tiền: "12.000đ" → 12000; rỗng → null */
export function parseVndInput(text: string): number | null {
  const digits = text.replace(/\D/g, '');
  return digits ? Number(digits) : null;
}

/** Ô nhập số điện thoại: chỉ giữ chữ số, tối đa 10 */
export function normalizePhoneInput(text: string): string {
  return text.replace(/\D/g, '').slice(0, 10);
}

/** Ngày lịch 'YYYY-MM-DD' → 'dd/mm/yyyy' (không đổi múi giờ) */
export function formatCalendarDate(date: string): string {
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y}`;
}

/** Thời điểm ISO UTC → 'dd/mm/yyyy HH:mm' giờ Việt Nam */
export function formatDateTimeVN(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('day')}/${get('month')}/${get('year')} ${get('hour')}:${get('minute')}`;
}
