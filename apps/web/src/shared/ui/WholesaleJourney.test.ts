import { describe, expect, it } from 'vitest';
import { requestJourneyStage } from './WholesaleJourney';

describe('request journey stage', () => {
  it('follows actual bids, production and handover', () => {
    expect(requestJourneyStage(0, [])).toBe('request');
    expect(requestJourneyStage(2, [])).toBe('bid');
    expect(requestJourneyStage(2, [{ status: 'IN_PRODUCTION', batches: [] }])).toBe('production');
    expect(requestJourneyStage(2, [{ status: 'HANDED_OVER', batches: [{}] }])).toBe('handover');
    expect(requestJourneyStage(2, [{ status: 'DELIVERED', batches: [{}] }])).toBe('trace');
  });

  it('does not advance past production while another allotment is still in progress', () => {
    expect(
      requestJourneyStage(2, [
        { status: 'DELIVERED', batches: [{}] },
        { status: 'IN_PRODUCTION', batches: [] },
      ]),
    ).toBe('production');
  });
});
