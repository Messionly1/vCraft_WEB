import { vietnamToday } from '../../shared/lib/format';

export { vietnamToday } from '../../shared/lib/format';

export interface BidFormValues {
  unitPrice: string;
  quantity: string;
  completionDate: string;
  note: string;
}

export const MAX_UNIT_PRICE_DIGITS = 13;

export function parseVndDigits(value: string): string | null {
  if (!/^[\d.]*$/.test(value)) return null;
  const digits = value.replace(/\./g, '');
  return digits.length <= MAX_UNIT_PRICE_DIGITS ? digits : null;
}

export function vndCaretPosition(formatted: string, digitsBeforeCaret: number): number {
  if (digitsBeforeCaret === 0) return 0;
  let digits = 0;
  for (let index = 0; index < formatted.length; index += 1) {
    if (/\d/.test(formatted.charAt(index))) digits += 1;
    if (digits === digitsBeforeCaret) return index + 1;
  }
  return formatted.length;
}

export function validateBidForm(
  values: BidFormValues,
  requestQuantity: number,
  today = vietnamToday(),
): Record<string, string> {
  const errors: Record<string, string> = {};
  const price = Number(values.unitPrice);
  const quantity = Number(values.quantity);
  if (!Number.isSafeInteger(price) || price < 1 || price > 1_000_000_000)
    errors.unitPrice = 'Đơn giá từ 1 đến 1.000.000.000 đồng.';
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > requestQuantity)
    errors.quantity = 'Số lượng phải từ 1 đến số lượng yêu cầu.';
  const date = values.completionDate;
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(`${date}T00:00:00Z`)) ||
    new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date ||
    date < today
  )
    errors.completionDate = 'Chọn ngày hoàn thành từ hôm nay theo giờ Việt Nam.';
  if (values.note.trim().length > 1000) errors.note = 'Ghi chú tối đa 1.000 ký tự.';
  return errors;
}
