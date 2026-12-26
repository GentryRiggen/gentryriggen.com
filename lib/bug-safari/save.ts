/**
 * The save, `localStorage["bug-safari:v1"]`. Read with care and never thrown
 * away: anything unknown is dropped, an unreadable save is set aside under
 * its own key, and two tabs' saves are joined, so a found bug stays found.
 */
import { BUG_IDS, PLACE_IDS } from "./bugs";
import { HELP_IDS } from "./helps";
import { joinProgress, newProgress, type Progress } from "./progress";

export const SAVE_KEY = "bug-safari:v1";
export const DAMAGED_KEY = "bug-safari:v1:damaged";
export const SAVE_SCHEMA = 1;
export const MAX_NAME = 14;

type Store = Pick<Storage, "getItem" | "setItem">;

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

/** A save's text as progress, or null when it can't be read at all. */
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
    seenPlaces: PLACE_IDS.filter((id) => id === "meadow" || seen.includes(id)),
  };
}

export function loadProgress(store: Store): Progress {
  try {
    const text = store.getItem(SAVE_KEY);
    if (text === null) return newProgress();
    const progress = parseSave(text);
    if (progress) return progress;
    store.setItem(DAMAGED_KEY, text);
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
    const there = text === null ? null : parseSave(text);
    if (there) joined = joinProgress(progress, there);
    store.setItem(SAVE_KEY, JSON.stringify({ schema: SAVE_SCHEMA, ...joined }));
  } catch {
    // Nothing to do; the game goes on.
  }
  return joined;
}
