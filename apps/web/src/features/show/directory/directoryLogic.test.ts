import { describe, expect, it } from 'vitest';
import { pinsForCards, radioKey, ribAngle, type Pin } from './directoryLogic';

const pin = (showroomId: string) => ({ showroomId, name: showroomId }) as Pin;

describe('pinsForCards', () => {
  it('keeps card order and skips cards without a pin and pins without a card', () => {
    const joined = pinsForCards([{ id: 'b' }, { id: 'x' }, { id: 'a' }], [pin('a'), pin('b'), pin('z')]);
    expect([...joined.keys()]).toEqual(['b', 'a']);
  });
  it('is empty without map data', () => {
    expect(pinsForCards([{ id: 'a' }], undefined).size).toBe(0);
  });
});

describe('radioKey', () => {
  it.each([
    ['ArrowRight', 0, 1],
    ['ArrowDown', 9, 0],
    ['ArrowLeft', 0, 9],
    ['ArrowUp', 5, 4],
    ['Home', 7, 0],
    ['End', 2, 9],
  ])('%s from %i → %i (10 options)', (key, index, next) => {
    expect(radioKey(key, index, 10)).toBe(next);
  });
  it('ignores other keys and empty groups', () => {
    expect(radioKey('Enter', 3, 10)).toBeNull();
    expect(radioKey('ArrowRight', 0, 0)).toBeNull();
  });
});

describe('ribAngle', () => {
  it('spreads ribs evenly and symmetrically', () => {
    expect(ribAngle(0, 5)).toBe(-70);
    expect(ribAngle(2, 5)).toBe(0);
    expect(ribAngle(4, 5)).toBe(70);
    expect(ribAngle(0, 1)).toBe(0);
  });
});
