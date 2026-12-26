/**
 * The bugs that hide by matching, and how well. The more often one has been
 * found, the harder it hides. Worked out from the times it was met, so there
 * is nothing more to save. Pure.
 */
import { HIDEOUTS, type BugId } from "./bugs";
import type { Progress } from "./progress";

/** Everybody with lots of hiding places. (The orb weaver's web gives her away.) */
export const SNEAKY: readonly BugId[] = (
  Object.keys(HIDEOUTS) as BugId[]
).filter((id) => id !== "orbweaver");
export const isSneaky = (id: BugId): boolean => SNEAKY.includes(id);

/** 0 easy, 1 anywhere, 2 the better spots, 3 the best ones, 4 a master. */
export type HideLevel = 0 | 1 | 2 | 3 | 4;

/** Times found, for each level. */
export const LEVEL_AT = [0, 1, 3, 6, 10] as const;

export function hideLevel(times: number): HideLevel {
  let level = 0;
  LEVEL_AT.forEach((at, i) => {
    if (times >= at) level = i;
  });
  return level as HideLevel;
}

/** From this level on it creeps somewhere else when nobody is looking. */
export const CREEPS_AT = 3;

/**
 * Which of its spots (easiest first) it may pick now: never one of the last
 * few, as long as there are others.
 */
export function spotsFor(
  count: number,
  level: HideLevel,
  recent: readonly number[] = []
): number[] {
  const all = Array.from({ length: count }, (_, i) => i);
  const from = [0, 0, Math.floor(count / 3), Math.floor(count / 2)];
  const some =
    level === 0
      ? all.slice(0, Math.ceil(count / 2))
      : all.slice(from[Math.min(level, 3)]);
  // The latest is the most important one to stay away from.
  for (let keep = recent.length; keep > 0; keep -= 1) {
    const others = some.filter((i) => !recent.slice(-keep).includes(i));
    if (others.length) return others;
  }
  return some;
}

/** What finding it that often makes you, from the third level. */
export const SEEKER_NAMES: Partial<Record<HideLevel, string>> = {
  3: "Sharp Eyes",
  4: "Master Seeker",
};

/** Marks for the Bug Book: none, one for Sharp Eyes, two for a master. */
export function seekerMarks(p: Progress, id: BugId): 0 | 1 | 2 {
  if (!isSneaky(id)) return 0;
  return Math.max(0, hideLevel(p.met[id] ?? 0) - 2) as 0 | 1 | 2;
}

export function mastered(p: Progress): number {
  return SNEAKY.filter((id) => seekerMarks(p, id) === 2).length;
}
