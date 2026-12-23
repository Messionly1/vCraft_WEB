import { describe, expect, it } from 'vitest';
import { auditTone, isTypingTarget, stepRow, waitingDays, waitingLabel } from './courtyard';

describe('admin courtyard', () => {
  it('counts waiting days in Vietnam time', () => {
    const now = new Date('2026-12-22T03:00:00Z'); // 10:00 in Vietnam
    expect(waitingDays('2026-12-22T01:00:00Z', now)).toBe(0);
    // 23:30 on 21/12 in Vietnam is yesterday, even though it is the same UTC date as now.
    expect(waitingDays('2026-12-21T16:30:00Z', now)).toBe(1);
    expect(waitingDays('2026-12-17T03:00:00Z', now)).toBe(5);
    expect(waitingLabel(0)).toBe('Nộp hôm nay');
    expect(waitingLabel(5)).toBe('Chờ 5 ngày');
  });

  it('steps J / K inside the list', () => {
    expect(stepRow(-1, 1, 4)).toBe(0);
    expect(stepRow(-1, -1, 4)).toBe(3);
    expect(stepRow(3, 1, 4)).toBe(3);
    expect(stepRow(0, -1, 4)).toBe(0);
    expect(stepRow(0, 1, 0)).toBe(-1);
  });

  it('leaves keys typed into fields alone', () => {
    expect(isTypingTarget({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true);
    expect(
      isTypingTarget({ tagName: 'A', isContentEditable: false } as unknown as EventTarget),
    ).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });

  it('colours audit lines by what happened', () => {
    expect(auditTone('PROFILE_APPROVE')).toBe('good');
    expect(auditTone('ACCOUNT_LOCK')).toBe('bad');
    expect(auditTone('NEWS_PIN')).toBe('plain');
  });
});
