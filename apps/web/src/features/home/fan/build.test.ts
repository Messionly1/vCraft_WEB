import { describe, expect, it } from 'vitest';
import { buildState, currentStep, mixColour, progressFromCentres } from './build';

describe('building fan', () => {
  it('draws nothing before the first step and everything at the end', () => {
    const start = buildState(0);
    expect(start.culm).toBe(0);
    expect(start.open).toBeCloseTo(1);
    const end = buildState(9);
    expect([
      end.culm,
      end.split,
      end.dry,
      end.frame,
      end.paper,
      end.paint,
      end.finish,
      end.done,
    ]).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
    expect(end.open).toBeCloseTo(1);
  });

  it('runs one stage per step', () => {
    const s = buildState(4.5);
    expect(s.frame).toBe(1);
    expect(s.paper).toBeCloseTo(0.5);
    expect(s.paint).toBe(0);
  });

  it('folds the fan halfway through the check step and reopens it', () => {
    expect(buildState(7.5).open).toBeCloseTo(0.15);
    expect(buildState(8).open).toBeCloseTo(1);
  });

  it('maps scroll position to progress from step centres', () => {
    const centres = [100, 300, 500];
    expect(progressFromCentres(centres, 100)).toBe(1);
    expect(progressFromCentres(centres, 200)).toBeCloseTo(1.5);
    expect(progressFromCentres(centres, 500)).toBe(3);
    expect(progressFromCentres(centres, 900)).toBe(3);
    expect(progressFromCentres(centres, 0)).toBeCloseTo(0.5);
    expect(progressFromCentres(centres, -500)).toBe(0);
    expect(progressFromCentres([], 10)).toBe(0);
  });

  it('names the current step for the caption', () => {
    expect(currentStep(0.2)).toBe(0);
    expect(currentStep(0.6)).toBe(1);
    expect(currentStep(4.4)).toBe(4);
    expect(currentStep(12)).toBe(9);
  });

  it('mixes colours', () => {
    expect(mixColour('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixColour('#7c8b48', '#d3ac72', 0)).toBe('#7c8b48');
    expect(mixColour('#7c8b48', '#d3ac72', 2)).toBe('#d3ac72');
  });
});
