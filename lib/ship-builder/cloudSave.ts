/**
 * Ship Builder in the site's account: the ship being built
 * (`ship-builder:autosave`), the ships in My Ships (`ship-builder:ships`)
 * and the challenge stars (`ship-builder:challenges`). Backups of damaged
 * saves and the picker and panel settings stay on the device. The
 * leaderboard's anonymous account (`plane-builder:lb-auth`, shared with Plane
 * Builder) travels in Plane Builder's bundle only, so two bundles never fight
 * over it.
 *
 * The ships hold the names children type. They go only to the player's own
 * owner-only cloud doc; analytics and the leaderboard never see them.
 */

import { applyAdopted } from "@/lib/account/deviceSave";
import type { Bundle, CloudGame } from "@/lib/account/cloudGame";
import { buildOf } from "@/lib/account/cloudSave";
import {
  MAX_DESIGNS,
  UNSAVED_KEY,
  totalStars,
  type ChallengeProgress,
  type DesignBests,
} from "./challenges/progress";
import { CHALLENGE_IDS } from "./challenges/definitions";
import {
  CHALLENGES_KEY,
  isNewerChallengesFormat,
  parseChallenges,
  serializeChallenges,
} from "./persist/challenges";
import {
  isRecord,
  parseAutosave,
  parseEntry,
  parseShipList,
} from "./persist/parseStored";
import { CURRENT_VERSION } from "./persist/schema";
import type { Ship } from "./model/types";
import { SHIP_BUILDER_VERSION } from "./version";

/** Mirrors `AUTOSAVE_KEY` and `SHIPS_KEY` in persist/local.ts. */
export const CLOUD_AUTOSAVE_KEY = "ship-builder:autosave";
export const CLOUD_SHIPS_KEY = "ship-builder:ships";

type CloudAutosave =
  | null
  | { ship: Ship; savedId: string | null }
  /** Stored, but this build can't read it (the game backs it up). */
  | { unreadable: string };

interface CloudShips {
  /** My Ships as the game lists them (newest first, one per id). */
  ships: { id: string; name: string; savedAt: number; ship: Ship }[];
  /** Kept in storage but hidden from the list: a newer build's entries. */
  hidden: unknown[];
}

interface ShipBuilderGame extends CloudShips {
  autosave: CloudAutosave;
  challenges: ChallengeProgress;
}

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/**
 * One parse per stored text: the account looks at the game every 15 seconds,
 * and a shelf of big ships takes a while to check.
 */
function lastOf<T>(read: (text: string) => T): (text: string) => T {
  let last: { text: string; value: T } | null = null;
  return (text) => {
    if (last?.text !== text) last = { text, value: read(text) };
    return last.value;
  };
}

const readShips = lastOf((text): CloudShips => {
  const raw = parseJson(text);
  // Corrupt text reads as no ships, and the next save replaces it.
  if (raw === null) return { ships: [], hidden: [] };
  if (!Array.isArray(raw)) return { ships: [], hidden: [raw] };
  return {
    ships: parseShipList(raw).map(({ id, name, savedAt, ship }) => ({
      id,
      name,
      savedAt,
      ship,
    })),
    hidden: raw.filter((entry) => parseEntry(entry) === null),
  };
});

const readAutosave = lastOf((text): CloudAutosave => {
  if (!text) return null;
  const parsed = parseAutosave(parseJson(text));
  return parsed.kind === "ok"
    ? { ship: parsed.ship, savedId: parsed.savedId }
    : { unreadable: text };
});

/** The game as the game itself would load it. */
function gameOf(bundle: Bundle): ShipBuilderGame {
  const shipsText = bundle[CLOUD_SHIPS_KEY];
  const autosaveText = bundle[CLOUD_AUTOSAVE_KEY];
  return {
    autosave: autosaveText === undefined ? null : readAutosave(autosaveText),
    ...(shipsText === undefined
      ? { ships: [], hidden: [] }
      : readShips(shipsText)),
    challenges: parseChallenges(bundle[CHALLENGES_KEY] ?? null),
  };
}

const isShipNewer = (ship: unknown): boolean =>
  isRecord(ship) && typeof ship.v === "number" && ship.v > CURRENT_VERSION;

/**
 * Every best of each (higher is better), ship by ship and challenge by
 * challenge. The other device's unsaved ship is not this one's (its stars are
 * in its copy), and no more than `MAX_DESIGNS` ships are ever kept.
 */
function joinBests(
  a: Record<string, DesignBests>,
  b: Record<string, DesignBests>
): Record<string, DesignBests> {
  const out: Record<string, DesignBests> = { ...a };
  for (const [key, bests] of Object.entries(b)) {
    if (key === UNSAVED_KEY) continue;
    if (!out[key] && Object.keys(out).length >= MAX_DESIGNS) continue;
    const joined: DesignBests = { ...out[key] };
    for (const id of CHALLENGE_IDS) {
      const value = bests[id];
      if (value !== undefined && (joined[id] ?? -1) < value) joined[id] = value;
    }
    out[key] = joined;
  }
  return out;
}

/**
 * Both devices' stars joined: the best of each challenge on each ship, all
 * time and this season (the later season's alone if they differ), and the
 * nickname from here if it has one. A newer build's text is kept as it is.
 */
export function joinedChallenges(
  mine: string | null,
  theirs: string | null
): string | null {
  if (isNewerChallengesFormat(mine)) return mine;
  if (isNewerChallengesFormat(theirs)) return theirs;
  const a = parseChallenges(mine);
  const b = parseChallenges(theirs);
  const season =
    a.season.number === b.season.number
      ? { ...a.season, designs: joinBests(a.season.designs, b.season.designs) }
      : b.season.number > a.season.number
        ? b.season
        : a.season;
  const out: ChallengeProgress = {
    designs: joinBests(a.designs, b.designs),
    nickname: a.nickname ?? b.nickname,
    season,
  };
  return serializeChallenges(out);
}

/**
 * Both games joined: every ship in My Ships from either, the newest save of
 * a ship both have (by id), every challenge's best star on each ship, and
 * the ship being built here (the other device's is in the copy set aside). Null when either can't be
 * read (then the one further on is kept and the other set aside).
 */
export function mergeShipBuilder(mine: Bundle, theirs: Bundle): Bundle | null {
  const listOf = (bundle: Bundle): unknown[] | null => {
    const text = bundle[CLOUD_SHIPS_KEY];
    if (text === undefined) return [];
    const raw = parseJson(text);
    return Array.isArray(raw) ? raw : null;
  };
  const a = listOf(mine);
  const b = listOf(theirs);
  if (!a || !b) return null;
  // parseShipList keeps the newest of each id; the entries stay as stored.
  const newest = new Set(
    parseShipList([...a, ...b]).map(({ id, savedAt }) => `${id} ${savedAt}`)
  );
  const seen = new Set<string>();
  const ships = [...a, ...b].filter((entry) => {
    const parsedEntry = parseEntry(entry);
    if (!parsedEntry) {
      // Kept as it was: a later build may read it.
      const text = JSON.stringify(entry);
      if (seen.has(text)) return false;
      seen.add(text);
      return true;
    }
    const key = `${parsedEntry.id} ${parsedEntry.savedAt}`;
    if (!newest.has(key) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const out: Bundle = { ...mine, [CLOUD_SHIPS_KEY]: JSON.stringify(ships) };
  const stars = joinedChallenges(
    mine[CHALLENGES_KEY] ?? null,
    theirs[CHALLENGES_KEY] ?? null
  );
  if (stars === null) delete out[CHALLENGES_KEY];
  else out[CHALLENGES_KEY] = stars;
  if (out[CLOUD_AUTOSAVE_KEY] === undefined && theirs[CLOUD_AUTOSAVE_KEY])
    out[CLOUD_AUTOSAVE_KEY] = theirs[CLOUD_AUTOSAVE_KEY];
  return out;
}

export const SHIP_BUILDER_CLOUD: CloudGame = {
  slug: "ship-builder",
  build: buildOf(SHIP_BUILDER_VERSION),
  keys: [CLOUD_AUTOSAVE_KEY, CLOUD_SHIPS_KEY, CHALLENGES_KEY],
  normalize: gameOf,
  // An empty hull, an empty shelf and no stars. The season number alone is
  // written by the leaderboard as the game opens, so it is not play.
  isUntouched(bundle) {
    const { autosave, ships, hidden, challenges } = gameOf(bundle);
    const isHullEmpty =
      autosave === null ||
      ("ship" in autosave && autosave.ship.parts.length === 0);
    return (
      isHullEmpty &&
      ships.length === 0 &&
      hidden.length === 0 &&
      challenges.nickname === null &&
      Object.keys(challenges.designs).length === 0 &&
      Object.keys(challenges.season.designs).length === 0
    );
  },
  // Ships in My Ships first, then stars, then a ship under way.
  progressOf(bundle) {
    const { autosave, ships, challenges } = gameOf(bundle);
    const isBuilding =
      autosave !== null && "ship" in autosave && autosave.ship.parts.length > 0;
    return (
      ships.length * 100_000 +
      totalStars(challenges) * 10 +
      (isBuilding ? 1 : 0)
    );
  },
  isNewer(bundle) {
    if (isNewerChallengesFormat(bundle[CHALLENGES_KEY] ?? null)) return true;
    const autosave = parseJson(bundle[CLOUD_AUTOSAVE_KEY] ?? "null");
    if (isRecord(autosave) && isShipNewer(autosave.ship)) return true;
    const ships = parseJson(bundle[CLOUD_SHIPS_KEY] ?? "null");
    return (
      Array.isArray(ships) &&
      ships.some((entry) => isRecord(entry) && isShipNewer(entry.ship))
    );
  },
  merge: mergeShipBuilder,
};

let hasApplied = false;

/**
 * Writes a game just taken from the account before anything reads the
 * save: the page it replaced may have saved its own ship as it went. Once a
 * page: later reads find the keys already written.
 */
export function applyShipBuilderAdopted(): void {
  if (hasApplied) return;
  hasApplied = true;
  applyAdopted(SHIP_BUILDER_CLOUD);
}

/** Test hook: the next read applies a pending game again. */
export function resetShipBuilderAdoptedForTests(): void {
  hasApplied = false;
}
