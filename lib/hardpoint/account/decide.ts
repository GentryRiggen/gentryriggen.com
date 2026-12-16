/**
 * What to do when this device and the account each have a game. Pure: the
 * table in docs/superpowers/specs/2026-12-16-hardpoint-accounts-design.md.
 */

import { duelsText, parseDuels } from "../duel/record";
import { bestRankOverall } from "../ranked/career";
import { rankName } from "../ranked/ranks";
import { SAVE_SCHEMA, type SaveData, parseSaveSalvaging } from "../save";
import { catchUpSeason } from "../seasons/catchUp";
import type { CloudSave, Kept } from "./cloud";

/** What this device last had in common with the account. */
export interface Common {
  rev: number;
  base: Kept | null;
}

export type Decision =
  /** Put this device's game up, as revision `rev`. */
  | { to: "put"; rev: number }
  /** Take the account's game. */
  | { to: "take" }
  /** Both moved on: the player picks. */
  | { to: "ask" }
  /** The same already. */
  | { to: "rest" }
  /** The account's game is from a newer Hardpoint: update first. */
  | { to: "update" }
  /** The account's game was deleted from another device. */
  | { to: "gone" };

/** A stored save as the game would load it now, or null if it can't be. */
export function readText(text: string, nowMs: number): SaveData | null {
  try {
    const parsed = parseSaveSalvaging(JSON.parse(text));
    return parsed && catchUpSeason(parsed.save, nowMs);
  } catch {
    return null;
  }
}

/** The schema a stored save says it is (0 when it says nothing). */
export function schemaOf(text: string): number {
  try {
    const { schema } = JSON.parse(text) as { schema?: unknown };
    return typeof schema === "number" ? schema : 0;
  } catch {
    return 0;
  }
}

/** Nothing here yet that anyone would miss. */
export function isUntouched(save: SaveData): boolean {
  const { wins, losses, runsStarted } = save.stats;
  return (
    save.career.first === null &&
    wins + losses + runsStarted + save.drills.cleared === 0
  );
}

/**
 * The same game? As the game reads both, so what loading does by itself (a
 * migration, a season turning over) is no change. `isLoose` leaves out the
 * settings: not worth a question.
 */
export function isSameSave(
  a: string,
  b: string,
  nowMs: number,
  isLoose = false
): boolean {
  if (a === b) return true;
  const one = readText(a, nowMs);
  const two = readText(b, nowMs);
  if (!one || !two) return false;
  const text = (save: SaveData) =>
    JSON.stringify(isLoose ? { ...save, settings: null } : save);
  return text(one) === text(two);
}

const isSameDuels = (a: string, b: string) =>
  a === b || duelsText(parseDuels(a)) === duelsText(parseDuels(b));

export function decide(
  local: Kept,
  cloud: CloudSave | "none",
  { rev, base }: Common,
  nowMs: number
): Decision {
  const mine = readText(local.save, nowMs);
  if (cloud === "none") {
    if (rev > 0) return { to: "gone" };
    return mine && isUntouched(mine) ? { to: "rest" } : { to: "put", rev: 1 };
  }
  if (schemaOf(cloud.save) > SAVE_SCHEMA) return { to: "update" };
  const theirs = readText(cloud.save, nowMs);
  // Nothing the game can read: this device's is the only one there is.
  if (!theirs) return { to: "put", rev: cloud.rev + 1 };
  if (base && cloud.rev === rev) {
    return isSameSave(local.save, base.save, nowMs) &&
      isSameDuels(local.duels, base.duels)
      ? { to: "rest" }
      : { to: "put", rev: rev + 1 };
  }
  if (isSameSave(local.save, cloud.save, nowMs, true)) return { to: "take" };
  if (base) {
    return isSameSave(local.save, base.save, nowMs, true)
      ? { to: "take" }
      : { to: "ask" };
  }
  // The first time this device meets the account.
  if (!mine || isUntouched(mine)) return { to: "take" };
  if (isUntouched(theirs)) return { to: "put", rev: cloud.rev + 1 };
  return { to: "ask" };
}

/** A game in two short lines, for choosing between two. */
export function describeSave(
  text: string,
  nowMs: number
): { title: string; line: string } {
  const save = readText(text, nowMs);
  if (!save) return { title: "Unknown", line: "This game can't be read" };
  const { wins, losses } = save.stats;
  const factions = save.career.unlocked.length;
  const count = (n: number, one: string, many: string) =>
    `${n} ${n === 1 ? one : many}`;
  return {
    title:
      save.drills.skipped || wins + losses > 0
        ? rankName(bestRankOverall(save.career))
        : isUntouched(save)
          ? "A new game"
          : "In training",
    line: [
      `${count(wins, "win", "wins")}, ${count(losses, "loss", "losses")}`,
      count(factions, "faction", "factions"),
    ].join(" · "),
  };
}
