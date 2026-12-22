import { describe, expect, it } from 'vitest';
import { journeySteps } from './ApplicationJourney';

describe('application journey', () => {
  it('waits at the review step while pending', () => {
    const steps = journeySteps('PENDING', '2026-12-20T03:00:00Z', 1);
    expect(steps.map((step) => step.state)).toEqual(['done', 'current', 'todo']);
    expect(steps[0]!.title).toBe('Nộp đơn');
  });

  it('marks a returned application and counts resubmissions', () => {
    const steps = journeySteps('REJECTED', '2026-12-20T03:00:00Z', 2, '2026-12-21T03:00:00Z');
    expect(steps.map((step) => step.state)).toEqual(['done', 'done', 'returned']);
    expect(steps[0]!.title).toBe('Nộp lại đơn (lần 2)');
  });
});
