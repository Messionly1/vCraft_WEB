import { describe, expect, it } from 'vitest';
import { nextRing } from './NotificationBell';

describe('nextRing', () => {
  it('rings only when the unread count goes up after the first load', () => {
    expect(nextRing(null, 3, 0)).toBe(0);
    expect(nextRing(3, 4, 0)).toBe(1);
    expect(nextRing(4, 2, 1)).toBe(1);
    expect(nextRing(2, 2, 1)).toBe(1);
  });
});
