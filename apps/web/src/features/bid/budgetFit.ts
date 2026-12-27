// "Thư báo giá" (đợt UX 40, SCR-28): so đơn giá với ngân sách người mua và phần đơn xưởng nhận. Hàm thuần.

export type BudgetFit = {
  /** Buyer budget per piece, rounded to the dong. */
  perPiece: number;
  /** Unit price / budget per piece − 1, as a whole percent (−8 = 8 % under budget). */
  deltaPercent: number;
  /** Position of the price on a 0 … 2× budget ruler, 0 … 1. */
  marker: number;
  label: string;
  tone: 'under' | 'near' | 'over';
};

/** Compares the unit price with the buyer's budget per piece; undefined when there is nothing to compare. */
export function budgetFit(
  unitPrice: number,
  budget: number | null | undefined,
  requestQuantity: number,
): BudgetFit | undefined {
  if (!budget || budget <= 0 || requestQuantity <= 0 || !(unitPrice > 0)) return undefined;
  const perPiece = Math.round(budget / requestQuantity);
  const deltaPercent = Math.round((unitPrice / perPiece - 1) * 100);
  const marker = Math.max(0, Math.min(1, unitPrice / perPiece / 2));
  if (Math.abs(deltaPercent) <= 2)
    return { perPiece, deltaPercent, marker, label: 'Sát ngân sách người mua', tone: 'near' };
  if (deltaPercent < 0)
    return {
      perPiece,
      deltaPercent,
      marker,
      label: `Thấp hơn ngân sách ${-deltaPercent}%`,
      tone: 'under',
    };
  return { perPiece, deltaPercent, marker, label: `Vượt ngân sách ${deltaPercent}%`, tone: 'over' };
}

/** Share of the request this bid covers, as a whole percent (capped at 100). */
export function shareOfRequest(quantity: number, requestQuantity: number): number {
  if (!(quantity > 0) || !(requestQuantity > 0)) return 0;
  return Math.min(100, Math.round((quantity / requestQuantity) * 100));
}
