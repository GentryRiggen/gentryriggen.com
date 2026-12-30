import type { Day } from "../boat/view";
import type { Level, SkillId } from "../types";

// How a child's levels move, in what the function and the pages say to each
// other. Types and two limits only, so a page may import it.

/** How long one that was woken up stays awake. */
export const AWAKE_DAYS = 14;
/** For how long the front page tells of a move. */
export const NEWS_DAYS = 7;

/** One time a level changed. */
export interface LevelMove {
  skill: SkillId;
  /** null: left out of their rounds. */
  from: Level | null;
  to: Level | null;
  at: number;
  /** rule: by itself, from how rounds went. */
  by: "rule" | "grown_up";
  /** With "rule": the days it is from, in order. */
  days?: Day[];
}

/** One of those by the rule, for a grown-up to take back. */
export interface UndoMove {
  skill: SkillId;
  at: number;
  from: Level;
  to: Level;
}

/** One that is ahead of the others in its subject. */
export type Nap =
  | { is: "resting" }
  /** Somebody woke it. */
  | { is: "awake"; until: number };
