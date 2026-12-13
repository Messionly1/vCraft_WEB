import { describe, expect, it } from 'vitest';
import { decorState } from './useDecorLive';

describe('decorState', () => {
  it('moves only when the page is ready, on screen and the tab is shown', () => {
    expect(decorState(true, true, true)).toBe('live');
  });

  it.each([
    [false, true, true],
    [true, false, true],
    [true, true, false],
  ])('stands still when ready=%s, inView=%s, tabVisible=%s', (ready, inView, tab) => {
    expect(decorState(ready, inView, tab)).toBe('still');
  });

  it('stands still once its time on screen has run out', () => {
    expect(decorState(true, true, true, true)).toBe('still');
  });
});
