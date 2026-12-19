/**
 * What to do when this device and the account each have a game. Pure: the
 * table in docs/superpowers/specs/2026-12-16-hardpoint-accounts-design.md.
 */

import { type Duels, duelsText, parseDuels } from "../duel/record";
import { bestRankOverall } from "../ranked/career";
import { rankName } from "../ranked/ranks";
import { SAVE_SCHEMA, type SaveData, parseSaveSalvaging } from "../save";
import { catchUpContracts } from "../contracts/contracts";
import { catchUpSeason } from "../seasons/catchUp";
import { BUILD, type CloudSave, type Kept } from "./cloud";

/** What this device last had in common with the account. */
export interface Common {
  rev: number;
  base: Kept | null;
  /** The player started over here, so an empty game is what they want. */
  hasStartedOver?: boolean;
  /** This device's save was found damaged, and what could be was kept. */
  isDamaged?: boolean;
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
    return parsed && catchUpContracts(catchUpSeason(parsed.save, nowMs), nowMs);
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
 * settings and which cards and scenes have been shown (some mark themselves):
 * not worth a question.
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
    JSON.stringify(
      isLoose
        ? {
            ...save,
            settings: null,
            declinedRev: 0,
            unlocksSeen: [],
            seasons: { ...save.seasons, seen: 0 },
          }
        : save
    );
  return text(one) === text(two);
}

const isSameDuels = (a: string, b: string) =>
  a === b || duelsText(parseDuels(a)) === duelsText(parseDuels(b));

/** What the player chose about sharing a deck. */
const CHOICES = ["isAsked", "isSharing", "callsign", "roll"] as const;

/**
 * The account's Duels record, with a choice about sharing made here since
 * `base` still standing: turning it off must never undo itself.
 */
export function withMyChoices(
  theirs: string,
  mine: string,
  base: string
): string {
  const [here, before] = [parseDuels(mine), parseDuels(base)];
  if (CHOICES.every((key) => here[key] === before[key])) return theirs;
  const { isAsked, isSharing, callsign, roll }: Duels = here;
  return duelsText({
    ...parseDuels(theirs),
    isAsked,
    isSharing,
    callsign,
    roll,
  });
}

export function decide(
  local: Kept,
  cloud: CloudSave | "none",
  { rev, base, hasStartedOver, isDamaged }: Common,
  nowMs: number
): Decision {
  const mine = readText(local.save, nowMs);
  if (cloud === "none") {
    if (rev > 0) return { to: "gone" };
    return mine && isUntouched(mine) ? { to: "rest" } : { to: "put", rev: 1 };
  }
  if (schemaOf(cloud.save) > SAVE_SCHEMA || cloud.build > BUILD)
    return { to: "update" };
  const theirs = readText(cloud.save, nowMs);
  // Nothing the game can read: this device's is the only one there is.
  if (!theirs) return { to: "put", rev: cloud.rev + 1 };
  if (
    base &&
    cloud.rev === rev &&
    isSameSave(local.save, base.save, nowMs) &&
    isSameDuels(local.duels, base.duels)
  )
    return { to: "rest" };
  // The save went missing here (cleared, unreadable): bring the game back.
  if (
    base &&
    !hasStartedOver &&
    (!mine || isUntouched(mine)) &&
    !isUntouched(theirs)
  )
    return { to: "take" };
  // What was saved from a damaged game never goes over a whole one unasked.
  if (base && isDamaged && !isSameSave(local.save, cloud.save, nowMs, true))
    return { to: "ask" };
  if (base && cloud.rev === rev) return { to: "put", rev: rev + 1 };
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
