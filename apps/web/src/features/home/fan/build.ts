// How far the "fan builds itself" drawing has got, from scroll progress through the nine steps.
// `progress` runs 0 … 9: step k is drawn while progress goes from k − 1 to k.
import { clamp01 } from './geometry';

export const STEP_COUNT = 9;

export interface BuildState {
  /** 1 · bamboo culm appears. */
  culm: number;
  /** 2 · culm splits into slats, slats get thinner. */
  split: number;
  /** 3 · slats dry from green to bamboo tan (and get dyed). */
  dry: number;
  /** 4 · slats gather round the pivot and spread into a frame. */
  frame: number;
  /** 5 · paper / cloth grows over the frame. */
  paper: number;
  /** 6 · the painting appears on the leaf. */
  paint: number;
  /** 7 · guard sticks and tassel. */
  finish: number;
  /** 8 · test fold: how far the fan is open (1 = open, dips while it is folded and reopened). */
  open: number;
  /** 9 · finished stamp. */
  done: number;
}

export function buildState(progress: number): BuildState {
  const u = (step: number) => clamp01(progress - (step - 1));
  const check = u(8);
  return {
    culm: u(1),
    split: u(2),
    dry: u(3),
    frame: u(4),
    paper: u(5),
    paint: u(6),
    finish: u(7),
    open: 1 - 0.85 * Math.sin(Math.PI * check),
    done: u(9),
  };
}

/** The step shown in the caption: 0 before the first step, then 1 … 9. */
export function currentStep(progress: number) {
  if (progress < 0.35) return 0;
  return Math.min(STEP_COUNT, Math.max(1, Math.round(progress)));
}

/**
 * Scroll progress from the vertical centres of the step elements: reaching step k's centre at the
 * anchor line (in viewport coordinates) means progress k.
 */
export function progressFromCentres(centres: number[], anchor: number) {
  const n = centres.length;
  if (n === 0) return 0;
  const first = centres[0]!;
  if (anchor <= first) {
    const gap = n > 1 ? centres[1]! - first : 400;
    return clamp01(1 - (first - anchor) / gap);
  }
  for (let k = 0; k < n - 1; k++) {
    const a = centres[k]!;
    const b = centres[k + 1]!;
    if (anchor < b) return k + 1 + (anchor - a) / (b - a);
  }
  return n;
}

function hex(value: string) {
  const n = Number.parseInt(value.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
}

/** Linear mix of two #rrggbb colours. */
export function mixColour(from: string, to: string, t: number) {
  const a = hex(from);
  const b = hex(to);
  const c = a.map((v, i) => Math.round(v + (b[i]! - v) * clamp01(t)));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
