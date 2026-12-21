import { describe, expect, it } from 'vitest';
import { cardFileName, cardJourneyLayout, cardStages, shortDate, wrapLines } from './cardLayout';

const m = (stageName: string, performedDate: string) => ({ stageName, performedDate });

describe('cardStages', () => {
  it('orders by date, keeping log order on the same day', () => {
    const { shown, more } = cardStages([
      m('Dán giấy', '2026-11-03'),
      m('Chẻ tre', '2026-11-01'),
      m('Chuốt nan', '2026-11-01'),
    ]);
    expect(shown.map((s) => s.name)).toEqual(['Chẻ tre', 'Chuốt nan', 'Dán giấy']);
    expect(shown.map((s) => s.n)).toEqual([1, 2, 3]);
    expect(more).toBe(0);
  });

  it('keeps the last stage when there are too many', () => {
    const many = Array.from({ length: 12 }, (_, i) =>
      m(`Bước ${i + 1}`, `2026-11-${String(i + 1).padStart(2, '0')}`),
    );
    const { shown, more } = cardStages(many, 9);
    expect(shown).toHaveLength(9);
    expect(shown[8]).toMatchObject({ n: 12, name: 'Bước 12' });
    expect(more).toBe(3);
  });
});

describe('wrapLines', () => {
  const measure = (s: string) => s.length;

  it('wraps on words', () => {
    expect(wrapLines('quạt giấy vẽ tay hoa sen', 10, 3, measure)).toEqual([
      'quạt giấy',
      'vẽ tay hoa',
      'sen',
    ]);
  });

  it('ends the last line with an ellipsis when it overflows', () => {
    const lines = wrapLines('quạt giấy vẽ tay hoa sen hồ tây', 10, 2, measure);
    expect(lines).toHaveLength(2);
    expect(lines[1]!.endsWith('…')).toBe(true);
    expect(lines[1]!.length).toBeLessThanOrEqual(10);
  });
});

describe('cardJourneyLayout', () => {
  it.each([
    [1, 3],
    [1, 9],
    [1, 12],
    [2, 7],
    [2, 9],
    [2, 12],
  ])('không vượt chân trang with %i title line(s) and %i steps', (titleLines, stepCount) => {
    const layout = cardJourneyLayout(titleLines, stepCount);
    const safeBottom = 1060;
    const rows = Math.ceil(layout.drawCount / 3);
    const lastCenterY = rows
      ? layout.rowStartY + (rows - 1) * layout.rowH + 36
      : layout.rowStartY;

    expect(layout.rowH).toBeGreaterThanOrEqual(52);
    expect(layout.rowH).toBeLessThanOrEqual(74);
    expect(lastCenterY + 26).toBeLessThanOrEqual(safeBottom);
    expect(lastCenterY + 29).toBeLessThanOrEqual(safeBottom);
    if (layout.moreY !== null) expect(layout.moreY).toBeLessThanOrEqual(safeBottom);
    expect(layout.drawCount + layout.more).toBe(stepCount);
  });

  it('keeps the existing positions for a short title and a few steps', () => {
    expect(cardJourneyLayout(1, 3)).toEqual({
      headingY: 814,
      rowStartY: 844,
      rowH: 74,
      drawCount: 3,
      more: 0,
      moreY: null,
    });
  });
});

describe('small helpers', () => {
  it('formats dates and file names', () => {
    expect(shortDate('2026-11-05')).toBe('05/11');
    expect(cardFileName('CS-AB12 CD')).toBe('vcraft-thiep-CS-AB12-CD.png');
  });
});
