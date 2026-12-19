/**
 * Flamelings in the site's account: the shelf (`flamelings:v1`) and the
 * anonymous account its friend cards live under (`flamelings:auth`), so a
 * pet's friend code still works on the next device. The tab lock and the
 * backups of damaged saves stay on the device.
 *
 * The save holds the pets' typed names. It goes only to the player's own
 * owner-only cloud doc; friend cards and analytics never see it.
 */

import type { Bundle, CloudGame } from "@/lib/account/cloudGame";
import { buildOf } from "@/lib/account/cloudSave";
import { collectionOf } from "./actions";
import { FLAMELINGS_AUTH_KEY } from "./online/client";
import { SAVE_KEY, parseSaveSalvaging, type ParsedSave } from "./save";
import type { Pet, SaveData } from "./types";
import { FLAMELINGS_VERSION } from "./version";

/** The save as the game would read it; null when it can't be read at all. */
function parsed(bundle: Bundle): ParsedSave | null {
  const text = bundle[SAVE_KEY];
  if (text === undefined) return { save: EMPTY, skipped: 0, newer: false };
  try {
    return parseSaveSalvaging(JSON.parse(text));
  } catch {
    return null;
  }
}

const EMPTY: SaveData = {
  v: 1,
  schema: 0,
  pets: [],
  memorial: [],
  collection: [],
  updatedAt: 0,
};

/**
 * What time does by itself: the meters drain and the clock marks move on
 * every tick (every 15 seconds while the game is open). Any device works
 * them out again from the time, so they are no reason to save.
 */
function withoutTime(pet: Pet): Partial<Pet> {
  const out: Partial<Pet> = { ...pet };
  delete out.tickedAt;
  delete out.fuel;
  delete out.joy;
  delete out.glow;
  delete out.ash;
  delete out.ashHours;
  return out;
}

export const FLAMELINGS_CLOUD: CloudGame = {
  slug: "flamelings",
  build: buildOf(FLAMELINGS_VERSION),
  keys: [SAVE_KEY, FLAMELINGS_AUTH_KEY],
  keepIfMissing: [FLAMELINGS_AUTH_KEY],
  // The anonymous account refreshes its token by itself: never a change.
  normalize(bundle) {
    const result = parsed(bundle);
    if (!result) return null;
    const save: Partial<SaveData> = {
      ...result.save,
      // Loading fills the collection in from the pets (saves before it).
      collection: collectionOf(result.save),
    };
    // Stamped on every save; the schema is the current one once loaded.
    delete save.schema;
    delete save.updatedAt;
    return { ...save, pets: result.save.pets.map(withoutTime) };
  },
  isUntouched(bundle) {
    const result = parsed(bundle);
    return (
      result !== null &&
      result.save.pets.length === 0 &&
      result.save.memorial.length === 0
    );
  },
  // Every pet's level, those in the Memory Grove too; then the collection.
  progressOf(bundle) {
    const save = parsed(bundle)?.save;
    if (!save) return 0;
    const levels = [...save.pets, ...save.memorial].reduce(
      (sum, pet) => sum + pet.level,
      0
    );
    return levels * 1000 + collectionOf(save).length;
  },
  isNewer: (bundle) => parsed(bundle)?.newer ?? false,
};
