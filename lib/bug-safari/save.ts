/**
 * The save, `localStorage["bug-safari:v2"]`. Read with care and never thrown
 * away: anything unknown is dropped, an unreadable save is set aside under
 * its own key, and two tabs' saves are joined, so a found bug stays found.
 *
 * The explorer's typed name is never in it: it has a key of its own, so that
 * whatever copies the save off this device can't take the name along. (1.0
 * kept both in `bug-safari:v1`, which is moved over and removed.)
 */
import { BUG_IDS, PLACE_IDS } from "./bugs";
import { HELP_IDS } from "./helps";
import { RARE_IDS } from "./rare";
import { TRICK_IDS } from "./tricks";
import { joinProgress, newProgress, type Progress } from "./progress";

export const SAVE_KEY = "bug-safari:v2";
export const NAME_KEY = "bug-safari:name";
export const OLD_SAVE_KEY = "bug-safari:v1";
export const DAMAGED_KEY = "bug-safari:v2:damaged";
export const SAVE_SCHEMA = 3;
export const MAX_NAME = 14;

export type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

function counts<K extends string>(
  raw: unknown,
  ids: readonly K[]
): Partial<Record<K, number>> {
  const out: Partial<Record<K, number>> = {};
  if (!isObject(raw)) return out;
  for (const id of ids) {
    const n = raw[id];
    if (typeof n === "number" && Number.isFinite(n) && n >= 1) {
      out[id] = Math.min(9999, Math.floor(n));
    }
  }
  return out;
}

export function cleanName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, MAX_NAME).trim();
}

/**
 * A save's text as progress, or null when it can't be read at all. Only a
 * 1.0 save has a name in it.
 */
export function parseSave(text: string): Progress | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(raw)) return null;
  const seen = Array.isArray(raw.seenPlaces) ? raw.seenPlaces : [];
  const raised = raw.raised;
  return {
    name: typeof raw.name === "string" ? cleanName(raw.name) : "",
    met: counts(raw.met, BUG_IDS),
    helped: counts(raw.helped, HELP_IDS),
    raised:
      typeof raised === "number" && raised >= 0
        ? Math.min(9999, Math.floor(raised))
        : 0,
    // New in schema 3; a save from before has none yet.
    tricked: counts(raw.tricked, TRICK_IDS),
    rare: counts(raw.rare, RARE_IDS),
    seenPlaces: PLACE_IDS.filter((id) => id === "meadow" || seen.includes(id)),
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

/** Progress as the save holds it: everything but the name. */
export function saveText(progress: Progress): string {
  const { met, helped, raised, tricked, rare, seenPlaces } = progress;
  return JSON.stringify({
    schema: SAVE_SCHEMA,
    met,
    helped,
    raised,
    tricked,
    rare,
    seenPlaces,
  });
}

function readName(store: Store): string {
  return cleanName(store.getItem(NAME_KEY) ?? "");
}

export function loadProgress(store: Store): Progress {
  try {
    const text = store.getItem(SAVE_KEY);
    if (text !== null) {
      const progress = parseSave(text);
      if (!progress) store.setItem(DAMAGED_KEY, text);
      return { ...(progress ?? newProgress()), name: readName(store) };
    }
    const old = store.getItem(OLD_SAVE_KEY);
    const moved = old === null ? null : parseSave(old);
    if (moved) {
      saveProgress(store, moved);
      // Only once the new one is really there.
      if (store.getItem(SAVE_KEY) !== null) store.removeItem(OLD_SAVE_KEY);
      return moved;
    }
    return { ...newProgress(), name: readName(store) };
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
    // Never a name from the save's text: the name has its own key.
    if (there) joined = joinProgress(progress, { ...there, name: "" });
    const { name } = joined;
    store.setItem(SAVE_KEY, saveText(joined));
    if (name && name !== readName(store)) store.setItem(NAME_KEY, name);
  } catch {
    // Nothing to do; the game goes on.
  }
  return joined;
}
