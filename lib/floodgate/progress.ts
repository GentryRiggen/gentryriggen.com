/** What a player has done. It only grows; settings are kept elsewhere. */
import { DARE_IDS } from "./dareIds";
import {
  FIND_IDS,
  VALLEY_IDS,
  type DareId,
  type FindId,
  type ValleyId,
} from "./types";

export interface TownDone {
  readonly folk: number;
  /** Of all its floods together. */
  readonly drops: number;
}

export interface Progress {
  /** Goal ids done, per valley. */
  readonly goals: Readonly<Partial<Record<ValleyId, readonly string[]>>>;
  readonly finds: readonly FindId[];
  /** The most floods held, per valley, in the Hold it! there was until 2.0. */
  readonly held: Readonly<Partial<Record<ValleyId, number>>>;
  /** Dares done, with the fewest swipes each took. */
  readonly dares: Readonly<Partial<Record<DareId, number>>>;
  /** Wishes granted, all valleys' (`creek-kite`). */
  readonly wishes: readonly string[];
  /** Towns looked after for all their years, by the number of their valley. */
  readonly towns: Readonly<Record<string, TownDone>>;
  /** The valley to open first. */
  readonly last: ValleyId;
}

export const newProgress = (): Progress => ({
  goals: {},
  finds: [],
  held: {},
  dares: {},
  wishes: [],
  towns: {},
  last: VALLEY_IDS[0],
});

export const goalsIn = (p: Progress, valley: ValleyId): readonly string[] =>
  p.goals[valley] ?? [];

/* Each of these gives back the very same progress when it brings no news. */

export function wakeGoal(
  p: Progress,
  valley: ValleyId,
  goal: string
): Progress {
  const had = goalsIn(p, valley);
  if (had.includes(goal)) return p;
  return { ...p, goals: { ...p.goals, [valley]: [...had, goal] } };
}

export const addFind = (p: Progress, find: FindId): Progress =>
  p.finds.includes(find) ? p : { ...p, finds: [...p.finds, find] };

export function wonDare(p: Progress, id: DareId, swipes: number): Progress {
  const best = p.dares[id];
  return best !== undefined && best <= swipes
    ? p
    : { ...p, dares: { ...p.dares, [id]: swipes } };
}

export const grantWish = (p: Progress, id: string): Progress =>
  p.wishes.includes(id) ? p : { ...p, wishes: [...p.wishes, id].sort() };

/** The better of the two: more drops, and then more folk. */
const better = (a: TownDone | undefined, b: TownDone): TownDone =>
  !a || b.drops > a.drops || (b.drops === a.drops && b.folk > a.folk) ? b : a;

export function finishTown(
  p: Progress,
  seed: number,
  town: TownDone
): Progress {
  const was = p.towns[seed];
  const now = better(was, town);
  return now === was ? p : { ...p, towns: { ...p.towns, [seed]: now } };
}

export const openFirst = (p: Progress, last: ValleyId): Progress =>
  p.last === last ? p : { ...p, last };

/** Two tabs, or two devices: nothing either has done is lost. `last` is `a`'s. */
export function joinProgress(a: Progress, b: Progress): Progress {
  const goals: Partial<Record<ValleyId, readonly string[]>> = {};
  const held: Partial<Record<ValleyId, number>> = {};
  for (const id of VALLEY_IDS) {
    const both = new Set([...goalsIn(a, id), ...goalsIn(b, id)]);
    if (both.size) goals[id] = Array.from(both).sort();
    const most = Math.max(a.held[id] ?? 0, b.held[id] ?? 0);
    if (most) held[id] = most;
  }
  const dares: Partial<Record<DareId, number>> = {};
  for (const id of DARE_IDS) {
    const few = Math.min(a.dares[id] ?? Infinity, b.dares[id] ?? Infinity);
    if (few < Infinity) dares[id] = few;
  }
  const towns: Record<string, TownDone> = { ...a.towns };
  for (const [seed, town] of Object.entries(b.towns))
    towns[seed] = better(towns[seed], town);
  return {
    goals,
    finds: FIND_IDS.filter(
      (id) => a.finds.includes(id) || b.finds.includes(id)
    ),
    held,
    dares,
    wishes: Array.from(new Set([...a.wishes, ...b.wishes])).sort(),
    towns,
    last: a.last,
  };
}
