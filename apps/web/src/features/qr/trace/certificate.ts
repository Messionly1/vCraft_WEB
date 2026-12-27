// Pure helpers for the printable "Phiếu nguồn gốc" of a batch (SCR-06): no DOM, testable in node.

export type CertMilestone = { stageName: string; performedDate: string };

/**
 * At most 12 milestones fit on the A5 sheet without pushing the QR footer off the page: keep the first
 * six and the latest six in date order. `no` is the step's position in the whole log, so the numbers
 * stay in step with the fan's ribs (e.g. 1–6, 35–40).
 */
export function selectCertificateMilestones<T extends CertMilestone>(
  milestones: readonly T[],
  max = 12,
) {
  const ordered = [...milestones]
    .sort((a, b) => a.performedDate.slice(0, 10).localeCompare(b.performedDate.slice(0, 10)))
    .map((milestone, i) => ({ milestone, no: i + 1 }));
  if (ordered.length <= max) return { milestones: ordered, omitted: 0 };

  const head = Math.ceil(max / 2);
  const kept = [...ordered.slice(0, head), ...ordered.slice(ordered.length - (max - head))];
  return { milestones: kept, omitted: ordered.length - kept.length };
}

/** dd/mm/yyyy from a calendar date ("2026-11-21") or an ISO timestamp, without timezone drift. */
export function certDate(value: string) {
  const [y, m, d] = value.slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : value;
}

/** "21/11/2026 – 29/11/2026", or one date when the log spans a single day. */
export function certSpan(milestones: readonly CertMilestone[]) {
  const days = milestones.map((m) => m.performedDate.slice(0, 10)).sort();
  const first = days[0];
  const last = days[days.length - 1];
  if (!first || !last) return '';
  return first === last ? certDate(first) : `${certDate(first)} – ${certDate(last)}`;
}

/**
 * Angles (degrees, 0 = straight up) of the ribs of the little fan drawn over the journey: one rib per
 * milestone, spread over `span` degrees and never closer than `minGap` so a long log stays readable.
 */
export function ribAngles(count: number, span = 150, minGap = 9) {
  if (count <= 0) return [];
  if (count === 1) return [0];
  const gap = Math.max(minGap, span / (count - 1));
  const total = gap * (count - 1);
  const half = Math.min(total, 170) / 2;
  const step = (half * 2) / (count - 1);
  return Array.from({ length: count }, (_, i) => Math.round((-half + i * step) * 10) / 10 + 0);
}

/** The public link printed under the QR, without the protocol so it fits on one line. */
export function certLink(origin: string, code: string) {
  return `${origin.replace(/^https?:\/\//, '')}/lo/${encodeURIComponent(code)}`;
}
