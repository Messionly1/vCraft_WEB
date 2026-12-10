// Đọc chiều dài quạt (cm) từ chuỗi kích thước tự do của sản phẩm, ví dụ "Dài 21 cm khi gấp".

/** Adult hand, wrist to fingertip, used as the reference object. */
export const HAND_CM = 18.5;
export const SIZE_MIN = 10;
export const SIZE_MAX = 90;

export function parseLengthCm(text?: string | null): number | null {
  if (!text) return null;
  const match = /(\d+(?:[.,]\d+)?)\s*(cm|mm|mét|m)(?![a-zà-ỹ])/i.exec(text);
  const [, digits, unit] = match ?? [];
  if (!digits || !unit) return null;
  const value = Number(digits.replace(',', '.'));
  const scale: Record<string, number> = { mm: 0.1, cm: 1, m: 100, mét: 100 };
  const cm = value * (scale[unit.toLowerCase()] ?? 1);
  return cm >= 5 && cm <= 200 ? cm : null;
}

/** "≈ 1,3 lần bàn tay" style ratio, one decimal, Vietnamese comma. */
export function handRatio(cm: number) {
  return (Math.round((cm / HAND_CM) * 10) / 10).toLocaleString('vi-VN');
}

/** The line the RFQ form adds to the description. */
export function sizeSentence(cm: number) {
  return `Kích thước mong muốn: dài khoảng ${Math.round(cm)} cm khi gấp.`;
}

/** Put the size line in the description, replacing an earlier one instead of stacking them. */
export function withSizeSentence(description: string, cm: number) {
  const line = sizeSentence(cm);
  const pattern = /Kích thước mong muốn: dài khoảng \d+ cm khi gấp\./;
  if (pattern.test(description)) return description.replace(pattern, line);
  const trimmed = description.trimEnd();
  return trimmed ? `${trimmed}\n${line}` : line;
}
