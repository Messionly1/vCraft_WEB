import { describe, expect, it } from 'vitest';
import {
  PAPER_START,
  RIB_MAX,
  RIB_MIN,
  SPREAD,
  bidRibs,
  edgeArc,
  paperReach,
  paperWidth,
  polar,
} from './bidFanGeometry';

const bid = (id: string, unitPrice: number) => ({ id, unitPrice, quantity: 100, selectable: true });

describe('bidRibs', () => {
  it('spreads ribs evenly from -SPREAD to +SPREAD in the given order', () => {
    const ribs = bidRibs([bid('a', 10), bid('b', 20), bid('c', 30)]);
    expect(ribs.map(({ angle }) => angle)).toEqual([-SPREAD, 0, SPREAD]);
  });
  it('puts a single bid upright', () => {
    expect(bidRibs([bid('a', 10)])[0]!.angle).toBe(0);
  });
  it('makes the dearest bid the longest rib and keeps cheap ribs visible', () => {
    const ribs = bidRibs([bid('a', 100), bid('b', 50), bid('c', 1)]);
    expect(ribs.map(({ length }) => length)).toEqual([RIB_MAX, 50, RIB_MIN]);
  });
  it('handles no bids', () => {
    expect(bidRibs([])).toEqual([]);
  });
});

describe('fan geometry', () => {
  it('narrows the paper as bids are added', () => {
    expect(paperWidth(1)).toBe(36);
    expect(paperWidth(9)).toBe(18);
  });
  it('points up at angle 0 and right at 90', () => {
    expect(polar(0, 10)).toEqual([0, -10]);
    expect(polar(90, 10)).toEqual([10, 0]);
  });
  it('draws no edge for nothing picked and clamps overflow', () => {
    expect(edgeArc(0, 100)).toBeNull();
    expect(edgeArc(2, 100)).toBe(edgeArc(1, 100));
  });
});

describe('paperReach', () => {
  it('papers from the handle to the edge as progress goes 0 → 100 and clamps outside', () => {
    expect(paperReach(0)).toBe(PAPER_START);
    expect(paperReach(100)).toBe(RIB_MAX);
    expect(paperReach(50)).toBe((PAPER_START + RIB_MAX) / 2);
    expect(paperReach(140)).toBe(RIB_MAX);
  });
});
