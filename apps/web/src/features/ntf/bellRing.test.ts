import { describe, expect, it } from 'vitest';
import { bellStep, nextRing } from './NotificationBell';

describe('nextRing', () => {
  it('rings only when the unread count goes up after the first load', () => {
    expect(nextRing(null, 3, 0)).toBe(0);
    expect(nextRing(3, 4, 0)).toBe(1);
    expect(nextRing(4, 2, 1)).toBe(1);
    expect(nextRing(2, 2, 1)).toBe(1);
  });
});

describe('bellStep', () => {
  it('does not ring when the page loads with unread items (count starts null)', () => {
    let state = bellStep(null, null);
    expect(state).toEqual({ seen: null, ring: false });
    state = bellStep(state.seen, 3);
    expect(state).toEqual({ seen: 3, ring: false });
    state = bellStep(state.seen, 4);
    expect(state).toEqual({ seen: 4, ring: true });
    state = bellStep(state.seen, 1);
    expect(state.ring).toBe(false);
  });
});
