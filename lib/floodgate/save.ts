/**
 * The save, `localStorage["floodgate:v1"]`. Read with care and never thrown
 * away: anything unknown is dropped, an unreadable save is set aside under
 * its own key, and two tabs' saves are joined, so what is awake stays awake.
 * A change to its shape needs a migration here. The land itself is kept
 * apart, on this device only (`land.ts`).
 */
import { DARE_IDS } from "./dareIds";
import {
  joinProgress,
  newProgress,
  type Progress,
  type TownDone,
} from "./progress";
import { FIND_IDS, VALLEY_IDS, type DareId, type ValleyId } from "./types";

export const SAVE_KEY = "floodgate:v1";
export const DAMAGED_KEY = "floodgate:v1:damaged";
export const SAVE_SCHEMA = 1;

export type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

/**
 * A goal's id is only checked for its form: the valleys (and all their ground)
 * needn't be loaded to read a save, and one a valley no longer has does no harm.
 */
const GOAL_ID = /^[a-z][a-z0-9-]{0,23}$/;
const MOST_GOALS = 12;
const MOST_WISHES = 99;
/** The number of a made valley, and the drops of its six floods. */
const SEED = /^[1-9][0-9]{0,4}$/;
const MOST_TOWNS = 300;
const MOST_DROPS = 18;
const MOST = 9999;

/** A whole number from `least` up, or null. */
const countOf = (raw: unknown, least: number): number | null =>
  typeof raw === "number" && Number.isFinite(raw) && raw >= least
    ? Math.min(MOST, Math.floor(raw))
    : null;

const idList = (raw: unknown, most: number): string[] =>
  Array.isArray(raw)
    ? Array.from(
        new Set(
          raw.filter(
            (x): x is string => typeof x === "string" && GOAL_ID.test(x)
          )
        )
      )
        .sort()
        .slice(0, most)
    : [];

/** A save's text as progress, or null when it can't be read at all. */
export function parseSave(text: string): Progress | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(raw)) return null;
  const goals: Partial<Record<ValleyId, readonly string[]>> = {};
  const held: Partial<Record<ValleyId, number>> = {};
  for (const id of VALLEY_IDS) {
    const done = idList(isObject(raw.goals) ? raw.goals[id] : null, MOST_GOALS);
    if (done.length) goals[id] = done;
    const n = countOf(isObject(raw.held) ? raw.held[id] : 0, 1);
    if (n !== null) held[id] = n;
  }
  const dares: Partial<Record<DareId, number>> = {};
  for (const id of DARE_IDS) {
    // One may be won by the river alone: no swipes at all.
    const n = countOf(isObject(raw.dares) ? raw.dares[id] : null, 0);
    if (n !== null) dares[id] = n;
  }
  // Not in a save from before 2.0.
  const towns: Record<string, TownDone> = {};
  const kept = isObject(raw.towns) ? Object.entries(raw.towns) : [];
  for (const [seed, town] of kept.slice(0, MOST_TOWNS)) {
    if (!SEED.test(seed) || !isObject(town)) continue;
    const folk = countOf(town.folk, 0);
    const drops = countOf(town.drops, 0);
    if (folk === null || drops === null) continue;
    towns[seed] = { folk, drops: Math.min(MOST_DROPS, drops) };
  }
  const { finds, last } = raw;
  return {
    goals,
    finds: Array.isArray(finds)
      ? FIND_IDS.filter((id) => finds.includes(id))
      : [],
    held,
    dares,
    // Not in a save from before 1.2.
    wishes: idList(raw.wishes, MOST_WISHES),
    towns,
    last: VALLEY_IDS.find((id) => id === last) ?? newProgress().last,
  };
}

/** Written by a newer game than this one can keep whole. */
export function isNewerSave(text: string): boolean {
  try {
    const raw: unknown = JSON.parse(text);
    return (
      isObject(raw) &&
      typeof raw.schema === "number" &&
      raw.schema > SAVE_SCHEMA
    );
  } catch {
    return false;
  }
}

export const saveText = (progress: Progress): string =>
  JSON.stringify({ schema: SAVE_SCHEMA, ...progress });

export function loadProgress(store: Store): Progress {
  try {
    const text = store.getItem(SAVE_KEY);
    if (text !== null) {
      const progress = parseSave(text);
      if (!progress) store.setItem(DAMAGED_KEY, text);
      return progress ?? newProgress();
    }
  } catch {
    // Storage is off or full: play on without a save.
  }
  return newProgress();
}

/** Writes progress, joined with whatever another tab saved meanwhile. */
export function saveProgress(store: Store, progress: Progress): Progress {
  let joined = progress;
  try {
    const text = store.getItem(SAVE_KEY);
    // A newer game's save: this old page plays on, and leaves it be.
    if (text !== null && isNewerSave(text)) return joined;
    const there = text === null ? null : parseSave(text);
    if (there) joined = joinProgress(progress, there);
    store.setItem(SAVE_KEY, saveText(joined));
  } catch {
    // Storage is off or full: play on without a save.
  }
  return joined;
}

/** Start over: the one thing that makes a save smaller. */
export function clearProgress(store: Store): Progress {
  try {
    store.setItem(SAVE_KEY, saveText(newProgress()));
  } catch {
    // Storage is off: there was nothing to clear.
  }
  return newProgress();
}
