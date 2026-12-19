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
import { totalStars, type ChallengeProgress } from "./challenges/progress";
import {
  CHALLENGES_KEY,
  isNewerChallengesFormat,
  parseChallenges,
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
