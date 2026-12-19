/**
 * Ever Onward in the site's account (lib/account): the one save key, read
 * through the game's own parse and migrations (`parseSaveReport`), so what
 * loading does by itself is never a change. Pure.
 *
 * Left out: the Little Machines key (`little-machines:save`: loading moves
 * it into the save key before anything else reads it), the last universe
 * opened (`ever-onward:last`), narration and weather settings, and the
 * backups of unreadable saves: all this device's own.
 *
 * No merge: one universe's run can't be joined with another device's run
 * of it, so when two devices both played, the one further on is kept and
 * the other is backed up on the device.
 */

import type { Bundle, CloudGame } from "@/lib/account/cloudGame";
import { buildOf } from "@/lib/account/cloudSave";
import { hasStartedUniverse } from "./engine/progress";
import { SAVE_KEY, SAVE_VERSION, parseSaveReport } from "./engine/save";
import type { SaveData } from "./engine/types";
import { EVER_ONWARD_VERSION } from "./version";

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The parsed text, or undefined when it isn't JSON. */
function jsonOf(bundle: Bundle): unknown {
  const text = bundle[SAVE_KEY];
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * The save as the game would load it (an unreadable universe left out, as
 * the game does); null when it can't read it at all. No key is a new game.
 */
function loadedOf(bundle: Bundle): SaveData | null {
  if (bundle[SAVE_KEY] === undefined)
    return { version: SAVE_VERSION, universes: {}, seenIntro: false };
  return parseSaveReport(jsonOf(bundle))?.save ?? null;
}

/**
 * How far the player has got: each universe's finished runs count most,
 * then the squares reached on its map, the ember upgrades bought and the
 * part of the run it is in.
 */
function progressOf(bundle: Bundle): number {
  const save = loadedOf(bundle);
  if (!save) return 0;
  let total = 0;
  for (const universe of Object.values(save.universes)) {
    const levels = Object.values(universe.prestigeUpgrades).reduce(
      (n, level) => n + level,
      0
    );
    total +=
      universe.completions * 10_000 +
      (universe.map?.visited.length ?? 0) * 1_000 +
      levels * 100 +
      universe.run.phase;
  }
  return total;
}

/** No universe played yet (opened, maybe; the intro seen, maybe). */
function isUntouched(bundle: Bundle): boolean {
  if (bundle[SAVE_KEY] === undefined) return true;
  const save = loadedOf(bundle);
  if (!save) return false;
  return !Object.values(save.universes).some(hasStartedUniverse);
}

function isNewer(bundle: Bundle): boolean {
  const raw = jsonOf(bundle);
  return (
    isRecord(raw) &&
    typeof raw.version === "number" &&
    Number.isFinite(raw.version) &&
    raw.version > SAVE_VERSION
  );
}

export const EVER_ONWARD_CLOUD: CloudGame = {
  slug: "ever-onward",
  build: buildOf(EVER_ONWARD_VERSION),
  keys: [SAVE_KEY],
  // The game saves every 10 s while playing: a minute between writes.
  minWriteMs: 60_000,
  normalize: loadedOf,
  isUntouched,
  progressOf,
  isNewer,
};
