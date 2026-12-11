import type { Schemas } from '../../../shared/api/client';

// "Thẻ tre khắc vạch" (SCR-25): the production log read against the 9 template stages. Each stage
// is a notch on a bamboo tally; a logged stage is carved. Pure so it can be tested.

type Stage = Schemas['ProcessStage'];
type Milestone = Schemas['Milestone'];

export interface Notch {
  key: string;
  /** Template stage, or undefined for a stage the workshop named itself. */
  stage?: Stage;
  name: string;
  milestones: Milestone[];
}

export interface Tally {
  notches: Notch[];
  /** Template stages left empty before the last carved one: buyers scanning the QR see the jump. */
  gaps: Stage[];
  /** Last carved template stage before the first gap (for the hint sentence). */
  gapFrom?: Stage;
  /** Next stage to log: the first empty template stage after the last carved one. */
  next?: Stage;
}

export function buildTally(stages: Stage[], milestones: Milestone[]): Tally {
  const ordered = [...stages].sort((a, b) => a.sortOrder - b.sortOrder);
  const known = new Set(ordered.map(({ id }) => id));
  const byStage = new Map<string, Milestone[]>();
  const own: Milestone[] = [];
  for (const milestone of milestones) {
    if (milestone.stageId && known.has(milestone.stageId)) {
      const list = byStage.get(milestone.stageId) ?? [];
      list.push(milestone);
      byStage.set(milestone.stageId, list);
    } else {
      own.push(milestone);
    }
  }
  const notches: Notch[] = ordered.map((stage) => ({
    key: stage.id,
    stage,
    name: stage.name,
    milestones: byStage.get(stage.id) ?? [],
  }));
  for (const milestone of own) {
    notches.push({ key: milestone.id, name: milestone.stageName, milestones: [milestone] });
  }
  let last = -1;
  ordered.forEach((stage, index) => {
    if (byStage.has(stage.id)) last = index;
  });
  const gaps = ordered.slice(0, Math.max(last, 0)).filter(({ id }) => !byStage.has(id));
  const firstGap = gaps[0] ? ordered.indexOf(gaps[0]) : -1;
  const gapFrom = firstGap > 0 ? ordered[firstGap - 1] : undefined;
  const next = ordered.slice(last + 1).find(({ id }) => !byStage.has(id)) ?? gaps[0];
  return { notches, gaps, gapFrom, next };
}
