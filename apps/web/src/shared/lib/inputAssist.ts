// Gợi ý và chuyển đổi khi nhập (tiêu chí 6 "xử lý nhập liệu"): đọc số tiền thành chữ, chọn nhanh ngày,
// đếm ngày còn lại, tự lưu bản nháp form trên thiết bị. Hàm thuần, không phụ thuộc React.

/** 12_500_000 → "12,5 triệu đồng"; 45_000 → "45 nghìn đồng"; 1_200_000_000 → "1,2 tỷ đồng" */
export function vndInWords(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '';
  const units: [number, string][] = [
    [1e9, 'tỷ'],
    [1e6, 'triệu'],
    [1e3, 'nghìn'],
  ];
  for (const [i, [size, word]] of units.entries()) {
    // 999.950 rounds to "1000 nghìn": say it in the next unit up instead ("khoảng 1 triệu").
    const up = units[i - 1];
    if (up && Math.round((amount / size) * 10) / 10 >= 1000) {
      const value = Math.round((amount / up[0]) * 10) / 10;
      const text = Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ',');
      return `${Math.round(value * up[0]) === Math.round(amount) ? '' : 'khoảng '}${text} ${up[1]} đồng`;
    }
    if (amount >= size) {
      const value = Math.round((amount / size) * 10) / 10;
      const text = Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ',');
      const exact = Math.round(value * size) === Math.round(amount);
      return `${exact ? '' : 'khoảng '}${text} ${word} đồng`;
    }
  }
  return `${Math.round(amount)} đồng`;
}

/** 'YYYY-MM-DD' + n calendar days (no time zone shift). */
export function addDays(date: string, days: number): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

/** Calendar days from `from` to `to` ('YYYY-MM-DD'). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** "còn 14 ngày (thứ Bảy, 26/12)" — help text next to a date field. */
export function dateHint(today: string, date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return '';
  const days = daysBetween(today, date);
  const weekday = ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'][
    new Date(`${date}T00:00:00Z`).getUTCDay()
  ];
  const [, m, d] = date.split('-');
  const when = `${weekday}, ${d}/${m}`;
  if (days === 0) return `Hôm nay (${when})`;
  if (days === 1) return `Ngày mai (${when})`;
  if (days < 0) return `Đã qua ${-days} ngày (${when})`;
  return `Còn ${days} ngày (${when})`;
}

export type QuickDate = { label: string; value: string };

/** Quick picks after `base`, kept inside [min, max] when given. */
export function quickDates(
  base: string,
  picks: [string, number][],
  min?: string,
  max?: string,
): QuickDate[] {
  return picks
    .map(([label, days]) => ({ label, value: addDays(base, days) }))
    .filter(({ value }) => (!min || value >= min) && (!max || value <= max));
}

const DRAFT_PREFIX = 'vc-form-draft:';

function storage(): Storage | undefined {
  try {
    return globalThis.localStorage ?? undefined;
  } catch {
    return undefined;
  }
}

/** A form draft saved on this device: { savedAt, values }. Broken JSON or a blocked storage means none. */
export function readFormDraft<T>(key: string): { savedAt: number; values: T } | null {
  try {
    const raw = storage()?.getItem(DRAFT_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt?: unknown; values?: unknown };
    return typeof parsed.savedAt === 'number' && parsed.values && typeof parsed.values === 'object'
      ? { savedAt: parsed.savedAt, values: parsed.values as T }
      : null;
  } catch {
    return null;
  }
}

export function writeFormDraft<T>(key: string, values: T, now = Date.now()) {
  try {
    storage()?.setItem(DRAFT_PREFIX + key, JSON.stringify({ savedAt: now, values }));
  } catch {
    /* storage full or blocked: drafts are a convenience only */
  }
}

export function clearFormDraft(key: string) {
  try {
    storage()?.removeItem(DRAFT_PREFIX + key);
  } catch {
    /* ignore */
  }
}
