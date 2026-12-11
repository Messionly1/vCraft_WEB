// "Tem treo cán quạt": a printable A4 sheet of QR tags for one batch, tied to the fan handles.
// Layout in millimetres so the printed QR has exactly the chosen size. Pure for tests.

export const QR_SIZES = [20, 30, 40] as const;
export type QrSize = (typeof QR_SIZES)[number];

/** Printable area of an A4 page with 10 mm margins. */
export const PAGE = { width: 190, height: 277 };

export const MAX_TAGS = 500;

/** Quiet zone of the QR standard: 4 light modules on every side (FR-QR-01 "viền trắng quanh mã"). */
export const QUIET_MODULES = 4;

/**
 * Printed width of the QR image, quiet zone included, so that the code itself (the dark modules'
 * square) is exactly `qr` millimetres. `modules` is the symbol size (e.g. 37 for version 5).
 */
export function qrBox(qr: QrSize, modules: number) {
  if (!(modules > 0)) return qr;
  return Math.ceil(((qr * (modules + 2 * QUIET_MODULES)) / modules) * 10) / 10;
}

/** One tag: QR (with its quiet zone) plus a strip above (string hole, village name) and below (code). */
export function tagCell(qr: QrSize, box: number = qr) {
  const pad = qr >= 30 ? 2.5 : 2;
  return {
    width: Math.round((box + pad * 2) * 10) / 10,
    height: Math.round((box + pad * 2 + (qr >= 30 ? 15 : 13)) * 10) / 10,
    pad,
  };
}

export function tagsPerPage(qr: QrSize, box: number = qr) {
  const { width, height } = tagCell(qr, box);
  const cols = Math.floor(PAGE.width / width);
  const rows = Math.floor(PAGE.height / height);
  return { cols, rows, perPage: cols * rows };
}

/** Default count: one tag per fan of the batch, capped to one full page. */
export function defaultTagCount(quantity: number, qr: QrSize, box: number = qr) {
  return Math.max(1, Math.min(quantity, tagsPerPage(qr, box).perPage));
}

export function clampTagCount(value: number) {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_TAGS, Math.max(1, Math.round(value)));
}

export function pageCount(count: number, qr: QrSize, box: number = qr) {
  return Math.ceil(clampTagCount(count) / tagsPerPage(qr, box).perPage);
}
