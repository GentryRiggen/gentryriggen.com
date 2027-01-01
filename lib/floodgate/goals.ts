/** The thirsty places: water that stays there wakes them. */
import { CELL, N, worldOf } from "./grid";
import type { Field, Goal, GoalNow, SessionEvent, Spot } from "./types";

/** Seconds of enough water that wake a place, and to dry out again. */
const FILLS_IN = 1.5;
const DRAINS_IN = 6;

export interface GoalWatch {
  readonly now: GoalNow;
  readonly cells: readonly number[];
  /** How high its ground was to begin with. */
  readonly from: number;
}

export function average(list: Float32Array, cells: readonly number[]): number {
  let sum = 0;
  for (const i of cells) sum += list[i];
  return cells.length ? sum / cells.length : 0;
}

/** Every cell in the circle, or in the ring outside `inner`. */
export function cellsIn({ x, z, r }: Spot, inner = 0): number[] {
  const cells: number[] = [];
  const reach = Math.max(r, CELL);
  for (let j = 0; j < N; j++) {
    const dz = worldOf(j) - z;
    if (Math.abs(dz) > reach) continue;
    for (let i = 0; i < N; i++) {
      const dx = worldOf(i) - x;
      const far = Math.hypot(dx, dz);
      if (far <= reach && far >= inner) cells.push(j * N + i);
    }
  }
  return cells;
}

export function watchGoal(
  field: Field,
  goal: Goal,
  isDone: boolean
): GoalWatch {
  // Only the outer ring of a moat, round its castle.
  const cells = cellsIn(goal, goal.drawn === "moat" ? goal.r * 0.7 : 0);
  return {
    now: { goal, part: isDone ? 1 : 0, isDone },
    cells,
    from: average(field.first, cells),
  };
}

export function sleepAgain(goals: readonly GoalWatch[]): void {
  for (const { now } of goals) {
    now.part = 0;
    now.isDone = false;
  }
}

/** `dt`: since it was last called. */
export function stepGoals(
  field: Field,
  goals: readonly GoalWatch[],
  dt: number
): SessionEvent[] {
  const events: SessionEvent[] = [];
  for (const { now, cells, from } of goals) {
    if (now.isDone) continue;
    const { goal } = now;
    if (goal.kind === "land") {
      const high = average(field.ground, cells);
      const part = (high - from) / Math.max(goal.need - from, 0.01);
      now.part = Math.min(1, Math.max(0, part));
    } else if (average(field.water, cells) > goal.need) {
      now.part = Math.min(1, now.part + dt / (goal.takes ?? FILLS_IN));
    } else {
      now.part = Math.max(0, now.part - dt / DRAINS_IN);
    }
    if (now.part < 1) continue;
    now.isDone = true;
    events.push({ kind: "goal", goal });
  }
  if (events.length && goals.every((g) => g.now.isDone)) {
    events.push({ kind: "awake" });
  }
  return events;
}
