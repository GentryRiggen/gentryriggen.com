/**
 * The save, `localStorage["tides-out:v1"]`. Read with care and never thrown
 * away: anything unknown is dropped, an unreadable save is set aside under
 * its own key, and two tabs' saves are joined, so a star had stays had. A
 * change to its shape needs a migration here.
 */
import {
  DRIVER_IDS,
  JOB_IDS,
  PAINT_IDS,
  PART_IDS,
  PART_TOP,
  SEA_IDS,
  SECRET_IDS,
  type TopperId,
} from "./ids";
import {
  isOpen,
  joinProgress,
  newProgress,
  type Look,
  type Progress,
} from "./progress";

export const SAVE_KEY = "tides-out:v1";
export const DAMAGED_KEY = "tides-out:v1:damaged";
export const SAVE_SCHEMA = 1;

export type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

const whole = (x: unknown, most: number): number =>
  typeof x === "number" && Number.isFinite(x) && x > 0
    ? Math.min(most, Math.floor(x))
    : 0;

function counts<K extends string>(
  raw: unknown,
  ids: readonly K[],
  most: number
): Partial<Record<K, number>> {
  const out: Partial<Record<K, number>> = {};
  if (!isObject(raw)) return out;
  for (const id of ids) {
    const n = whole(raw[id], most);
    if (n) out[id] = n;
  }
  return out;
}

function bests(raw: unknown): Progress["best"] {
  const out: Progress["best"] = {};
  if (!isObject(raw)) return out;
  for (const id of JOB_IDS) {
    const n = raw[id];
    if (typeof n === "number" && Number.isFinite(n) && n >= 0 && n < 1e7)
      out[id] = Math.round(n * 100) / 100;
  }
  return out;
}

const some = <T extends string>(raw: unknown, ids: readonly T[]): T[] =>
  Array.isArray(raw) ? ids.filter((id) => raw.includes(id)) : [];

/** A save's text as progress, or null when it can't be read at all. */
export function parseSave(text: string): Progress | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(raw)) return null;
  const fresh = newProgress();
  const secrets = some(raw.secrets, SECRET_IDS);
  const look = isObject(raw.look) ? raw.look : {};
  const pick = <T extends string>(x: unknown, ids: readonly T[], or: T): T =>
    ids.find((id) => id === x) ?? or;
  const toppers: readonly TopperId[] = ["surfboard", "none", ...secrets];
  const cleanLook: Look = {
    paint: pick(look.paint, PAINT_IDS, fresh.look.paint),
    driver: pick(look.driver, DRIVER_IDS, fresh.look.driver),
    topper: pick(look.topper, toppers, fresh.look.topper),
  };
  const progress: Progress = {
    earned: whole(raw.earned, 1e7),
    stars: counts(raw.stars, JOB_IDS, 3),
    best: bests(raw.best),
    parts: counts(raw.parts, PART_IDS, PART_TOP),
    secrets,
    seen: some(raw.seen, SEA_IDS),
    flips: whole(raw.flips, 1e7),
    look: cleanLook,
    sea: pick(raw.sea, SEA_IDS, fresh.sea),
  };
  if (!isOpen(progress, progress.sea)) progress.sea = "coral";
  return progress;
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
