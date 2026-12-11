// "Tem treo cán quạt": a printable A4 sheet of QR tags for one batch, tied to the fan handles.
// Layout in millimetres so the printed QR has exactly the chosen size. Pure for tests.

export const QR_SIZES = [20, 30, 40] as const;
export type QrSize = (typeof QR_SIZES)[number];

/** Printable area of an A4 page with 10 mm margins. */
export const PAGE = { width: 190, height: 277 };

export const MAX_TAGS = 500;

/** One tag: QR plus a strip above (string hole, village name) and below (batch code). */
export function tagCell(qr: QrSize) {
  const pad = qr >= 30 ? 3 : 2.5;
  return {
    width: qr + pad * 2,
    height: qr + pad * 2 + (qr >= 30 ? 15 : 13),
    pad,
  };
}

export function tagsPerPage(qr: QrSize) {
  const { width, height } = tagCell(qr);
  const cols = Math.floor(PAGE.width / width);
  const rows = Math.floor(PAGE.height / height);
  return { cols, rows, perPage: cols * rows };
}

/** Default count: one tag per fan of the batch, capped to one full page. */
export function defaultTagCount(quantity: number, qr: QrSize) {
  return Math.max(1, Math.min(quantity, tagsPerPage(qr).perPage));
}

export function clampTagCount(value: number) {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_TAGS, Math.max(1, Math.round(value)));
}

export function pageCount(count: number, qr: QrSize) {
  return Math.ceil(clampTagCount(count) / tagsPerPage(qr).perPage);
}
