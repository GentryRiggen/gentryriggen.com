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
import { MAX_PETS, collectionOf } from "./actions";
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

/** The same pet on both shelves: the one looked after more. */
const furtherOn = (a: Pet, b: Pet): Pet =>
  a.level !== b.level
    ? a.level > b.level
      ? a
      : b
    : a.xp !== b.xp
      ? a.xp > b.xp
        ? a
        : b
      : a.tickedAt >= b.tickedAt
        ? a
        : b;

/**
 * Both shelves joined, pet by pet (by id): every pet from either, the one
 * further on when both have it, one gone to the Memory Grove stays there,
 * and every item either collected. Both shelves are set aside as copies
 * before a join, so what the pet left behind had (its sparks, its glade)
 * can be got back on /account. Null when they don't fit one shelf (then
 * the one further on is kept and the other set aside).
 */
export function mergeFlamelings(mine: Bundle, theirs: Bundle): Bundle | null {
  const a = parsed(mine);
  const b = parsed(theirs);
  if (!a || !b || a.newer || b.newer) return null;
  const memorial = new Map(a.save.memorial.map((m) => [m.id, m]));
  for (const m of b.save.memorial)
    if (!memorial.has(m.id)) memorial.set(m.id, m);
  const pets = new Map<string, Pet>();
  for (const pet of [...a.save.pets, ...b.save.pets]) {
    if (memorial.has(pet.id)) continue;
    const there = pets.get(pet.id);
    pets.set(pet.id, there ? furtherOn(there, pet) : pet);
  }
  if (pets.size > MAX_PETS) return null;
  const save: SaveData = {
    ...a.save,
    pets: [...pets.values()],
    memorial: [...memorial.values()],
    collection: Array.from(
      new Set([...collectionOf(a.save), ...collectionOf(b.save)])
    ),
    updatedAt: Math.max(a.save.updatedAt, b.save.updatedAt),
  };
  // This device keeps its own friend-card account; the other's pets keep
  // their codes.
  const out: Bundle = { ...mine, [SAVE_KEY]: JSON.stringify(save) };
  if (out[FLAMELINGS_AUTH_KEY] === undefined && theirs[FLAMELINGS_AUTH_KEY])
    out[FLAMELINGS_AUTH_KEY] = theirs[FLAMELINGS_AUTH_KEY];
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
  merge: mergeFlamelings,
};
