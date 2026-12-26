/**
 * Bug Safari in the site's account (lib/account): the one save key, read
 * through the game's own load. Two devices that both played are joined the
 * way two tabs are (`joinProgress`), so a bug met on either stays met. Pure.
 *
 * Left out on purpose: the explorer's typed name (`bug-safari:name`), which
 * never leaves the device, and the set-aside unreadable save.
 */
import type { Bundle, CloudGame } from "@/lib/account/cloudGame";
import { buildOf } from "@/lib/account/cloudSave";
import {
  helpsDone,
  joinProgress,
  newProgress,
  type Progress,
} from "./progress";
import { parseSave, SAVE_KEY, SAVE_SCHEMA, saveText } from "./save";
import { BUG_SAFARI_VERSION } from "./version";

/** The save as the game would load it, nameless; null when unreadable. */
function progressIn(bundle: Bundle): Progress | null {
  const text = bundle[SAVE_KEY];
  const progress = text === undefined ? newProgress() : parseSave(text);
  return progress && { ...progress, name: "" };
}

/** Every meeting, rescue and butterfly: it only grows. */
function progressOf(bundle: Bundle): number {
  const p = progressIn(bundle);
  if (!p) return 0;
  const met = Object.values(p.met).reduce((sum, n) => sum + (n ?? 0), 0);
  return met + helpsDone(p) + p.raised;
}

function isNewer(bundle: Bundle): boolean {
  try {
    const raw = JSON.parse(bundle[SAVE_KEY] ?? "null") as {
      schema?: unknown;
    } | null;
    return typeof raw?.schema === "number" && raw.schema > SAVE_SCHEMA;
  } catch {
    return false;
  }
}

function merge(mine: Bundle, theirs: Bundle): Bundle | null {
  if (isNewer(mine) || isNewer(theirs)) return null;
  const here = progressIn(mine);
  const there = progressIn(theirs);
  if (!here || !there) return null;
  return { [SAVE_KEY]: saveText(joinProgress(here, there)) };
}

export const BUG_SAFARI_CLOUD: CloudGame = {
  slug: "bug-safari",
  build: buildOf(BUG_SAFARI_VERSION),
  keys: [SAVE_KEY],
  normalize: progressIn,
  // An unreadable save is not an empty one.
  isUntouched: (bundle) =>
    progressIn(bundle) !== null && progressOf(bundle) === 0,
  progressOf,
  merge,
  isNewer,
};
