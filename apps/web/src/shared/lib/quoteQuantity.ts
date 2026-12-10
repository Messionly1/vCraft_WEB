// Quantity handed from a product page to the new quote request form (`?soLuong=`, FR-RFQ-01).

/** RFQ quantity limit (QuoteRequestCreateInput.quantity). */
export const RFQ_QTY_MAX = 1_000_000;

/** A whole number within the RFQ limits, else null. */
export function parseQuantityParam(raw: string | null): number | null {
  if (!raw || !/^\d{1,7}$/.test(raw)) return null;
  const value = Number(raw);
  return value >= 1 && value <= RFQ_QTY_MAX ? value : null;
}
