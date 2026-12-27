// "Thiệp khoe lô quạt": a 1080 × 1350 picture of one batch to post on social media (SCR-06,
// FR-QR-03). Pure layout helpers; the drawing lives in ShareCard.tsx.

export const CARD_W = 1080;
export const CARD_H = 1350;
export const CARD_STAGES = 9;
const CARD_FOOTER_Y = CARD_H - 250;
const CARD_FOOTER_CLEARANCE = 40;
const CARD_ROW_H = 74;
const CARD_MIN_ROW_H = 52;
const CARD_STAGE_RADIUS = 26;

export interface CardStage {
  n: number;
  name: string;
  date: string;
}

export interface CardJourneyLayout {
  headingY: number;
  rowStartY: number;
  rowH: number;
  drawCount: number;
  more: number;
  moreY: number | null;
}

/** Fit the journey below the title while keeping every stage and overflow label clear of the footer. */
export function cardJourneyLayout(titleLineCount: number, stepCount: number): CardJourneyLayout {
  const headingY = 700 + titleLineCount * 60 + 54;
  const rowStartY = headingY + 30;
  const total = Math.max(0, Math.floor(stepCount));
  const maxDraw = Math.min(total, CARD_STAGES);
  const safeBottom = CARD_FOOTER_Y - CARD_FOOTER_CLEARANCE;

  for (let drawCount = maxDraw; drawCount >= 0; drawCount -= 1) {
    for (let rowH = CARD_ROW_H; rowH >= CARD_MIN_ROW_H; rowH -= 1) {
      const rows = Math.ceil(drawCount / 3);
      const lastCenterY = rows ? rowStartY + (rows - 1) * rowH + 36 : rowStartY;
      const stagesFit = !drawCount || lastCenterY + CARD_STAGE_RADIUS <= safeBottom;
      const more = total - drawCount;
      const moreY = more ? rowStartY + rows * rowH + 20 : null;
      const overflowFits = moreY === null || moreY + 6 <= safeBottom;
      if (stagesFit && overflowFits) {
        return { headingY, rowStartY, rowH, drawCount, more, moreY };
      }
    }
  }

  return {
    headingY,
    rowStartY,
    rowH: CARD_MIN_ROW_H,
    drawCount: 0,
    more: total,
    moreY: rowStartY + 20,
  };
}

/** Stages in date order (stable for the same day), at most `max`, and how many were left out. */
export function cardStages(
  milestones: readonly { stageName: string; performedDate: string }[],
  max = CARD_STAGES,
) {
  const ordered = milestones
    .map((m, i) => ({ m, i }))
    .sort((a, b) => a.m.performedDate.localeCompare(b.m.performedDate) || a.i - b.i)
    .map(({ m }, index) => ({ n: index + 1, name: m.stageName, date: m.performedDate }));
  // With more stages than seats, keep the first ones and the very last (the finishing step).
  if (ordered.length <= max) return { shown: ordered, more: 0 };
  const shown = [...ordered.slice(0, max - 1), ordered[ordered.length - 1]!];
  return { shown, more: ordered.length - max };
}

/** "dd/mm" of a YYYY-MM-DD date. */
export function shortDate(date: string) {
  const [, month, day] = date.split('-');
  return day && month ? `${day}/${month}` : date;
}

/**
 * Break `text` into at most `maxLines` lines no wider than `maxWidth` (measured by `measure`),
 * with "…" on the last line when it does not fit.
 */
export function wrapLines(
  text: string,
  maxWidth: number,
  maxLines: number,
  measure: (s: string) => number,
) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  let i = 0;
  for (; i < words.length; i += 1) {
    const next = line ? `${line} ${words[i]}` : words[i]!;
    if (measure(next) <= maxWidth || !line) {
      line = next;
      continue;
    }
    lines.push(line);
    line = words[i]!;
    if (lines.length === maxLines) break;
  }
  if (lines.length < maxLines && line) {
    lines.push(line);
    line = '';
    i = words.length;
  }
  if (i < words.length || line) {
    let last = lines[lines.length - 1] ?? '';
    while (last && measure(`${last}…`) > maxWidth) last = last.slice(0, -1).trimEnd();
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

/** Points of the fan-shaped photo window: pivot at the bottom, opening `span` degrees. */
export function fanSector(cx: number, pivotY: number, radius: number, inner: number, span = 150) {
  const half = (span / 2) * (Math.PI / 180);
  return {
    start: -Math.PI / 2 - half,
    end: -Math.PI / 2 + half,
    outer: radius,
    inner: radius * inner,
    cx,
    cy: pivotY,
  };
}

/** File name for the downloaded card. */
export function cardFileName(code: string) {
  return `vcraft-thiep-${code.replace(/[^\w-]+/g, '-')}.png`;
}
