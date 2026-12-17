/**
 * When Juno or Cass turns up (0.63.0). Pure: the save keeps a `CostarState`,
 * each battle moves it on, and a visit is due when enough wins have gone by
 * since the last one, or after a bad run. Not every win: they are worth
 * waiting for.
 */
import { type Costar, type Visit } from "./costars";

export interface CostarState {
  /** Story visits seen, in order. */
  story: number;
  /** Hellos seen, once the story is told. */
  later: number;
  /** Visits after a bad run. */
  comfort: number;
  /** Wins since the last visit. */
  wins: number;
  /** Losses in a row. */
  losses: number;
}

export const NO_VISITS: CostarState = {
  story: 0,
  later: 0,
  comfort: 0,
  wins: 0,
  losses: 0,
};

/** Wins between visits, round and round: the first comes soon. */
export const GAPS: readonly number[] = [2, 3, 4, 3, 5, 4, 5];
/** Once the story is told, they come a little less often. */
const LATER_EXTRA = 2;
/** A run this bad brings them round. */
export const BAD_RUN = 3;

export type VisitKind = "story" | "later" | "comfort";

export interface DueVisit {
  kind: VisitKind;
  visit: Visit;
}

/** A battle is over: `isWin` says how it went. */
export function afterBattle(state: CostarState, isWin: boolean): CostarState {
  return isWin
    ? { ...state, wins: state.wins + 1, losses: 0 }
    : { ...state, losses: state.losses + 1 };
}

const isToldOf = (state: CostarState, costar: Costar) =>
  state.story >= costar.story.length;

/** How many wins until the next visit after `seen` of them. */
export function gapAfter(state: CostarState, costar: Costar): number {
  const seen = state.story + state.later;
  return GAPS[seen % GAPS.length] + (isToldOf(state, costar) ? LATER_EXTRA : 0);
}

/** Who has something to say now, and what; null if nobody. */
export function dueVisit(state: CostarState, costar: Costar): DueVisit | null {
  if (state.losses >= BAD_RUN)
    return {
      kind: "comfort",
      visit: costar.comfort[state.comfort % costar.comfort.length],
    };
  if (state.wins < gapAfter(state, costar)) return null;
  return isToldOf(state, costar)
    ? { kind: "later", visit: costar.later[state.later % costar.later.length] }
    : { kind: "story", visit: costar.story[state.story] };
}

/** A visit of `kind` has been seen. */
export function seenVisit(state: CostarState, kind: VisitKind): CostarState {
  return kind === "comfort"
    ? { ...state, comfort: state.comfort + 1, losses: 0 }
    : { ...state, [kind]: state[kind] + 1, wins: 0 };
}

const count = (v: unknown) =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1e6 ? v : 0;

/** A stored state, field by field; anything unreadable starts at nothing. */
export function parseCostar(v: unknown): CostarState {
  if (!v || typeof v !== "object") return NO_VISITS;
  const o = v as Record<string, unknown>;
  return {
    story: count(o.story),
    later: count(o.later),
    comfort: count(o.comfort),
    wins: count(o.wins),
    losses: count(o.losses),
  };
}
