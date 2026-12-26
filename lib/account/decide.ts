/**
 * What to do when this device and the account each have a game's save.
 * Pure. Like Hardpoint's (lib/hardpoint/account/decide.ts), except that when
 * both have moved on nobody is asked: the games join if the game can join
 * them, else the one further on is kept, else the one played last; the other
 * is always backed up on this device first. Progress is never dropped
 * silently.
 */

import {
  type Bundle,
  type CloudGame,
  gameFingerprint,
  isReadable,
  isSameGame,
  isUntouched,
  progressOf,
} from "./cloudGame";
import type { CloudSave } from "./cloudSave";

/** What this device last had in common with the account. */
export interface Common {
  rev: number;
  /** The game at `rev`, as both had it (`gameFingerprint`). */
  base: string | null;
  /** When the game here was first seen to differ from `base`. */
  changedAt: number | null;
  /** The player started over here, so an empty game is what they want. */
  hasStartedOver: boolean;
  /**
   * The player got an earlier copy back here (from /account): it goes up
   * over the account's, which is set aside first.
   */
  isRestored?: boolean;
}

export type Decision =
  /** Put this device's game up, as revision `rev`. */
  | { to: "put"; rev: number; backUp?: "theirs" }
  /** Take the account's game. */
  | { to: "take"; backUp?: "mine" }
  /** Both played: put the two joined up as `rev` and take them here. */
  | { to: "merge"; rev: number; merged: Bundle }
  /** The same already. */
  | { to: "rest" }
  /** The account's game is from a newer build: update first. */
  | { to: "update" }
  /** The account's game was deleted from another device. */
  | { to: "gone" };

export interface Cloud {
  bundle: Bundle | null;
  save: CloudSave;
}

export function decide(
  game: CloudGame,
  mine: Bundle,
  cloud: Cloud | "none",
  { rev, base, changedAt, hasStartedOver, isRestored }: Common
): Decision {
  // This device's game is from a newer build: never put up or replaced.
  if (game.isNewer?.(mine)) return { to: "update" };
  const isEmptyHere = isUntouched(game, mine);
  if (cloud === "none") {
    if (isRestored) return { to: "put", rev: 1 };
    if (rev > 0) return { to: "gone" };
    return isEmptyHere ? { to: "rest" } : { to: "put", rev: 1 };
  }
  const { bundle: theirs, save } = cloud;
  if (save.build > game.build) return { to: "update" };
  // Nothing this game can read: this device's is the only one there is.
  if (!theirs || !isReadable(game, theirs)) {
    if (theirs && game.isNewer?.(theirs)) return { to: "update" };
    return isEmptyHere ? { to: "rest" } : { to: "put", rev: save.rev + 1 };
  }
  if (game.isNewer?.(theirs)) return { to: "update" };
  if (isRestored) return { to: "put", rev: save.rev + 1, backUp: "theirs" };
  const isMineSame = base !== null && gameFingerprint(game, mine) === base;
  if (base && save.rev === rev && isMineSame) return { to: "rest" };
  const isEmptyThere = isUntouched(game, theirs);
  // The save went missing here (cleared, unreadable): bring the game back.
  if (base && !hasStartedOver && isEmptyHere && !isEmptyThere)
    return { to: "take" };
  // Damaged here: the account's is the good one (this text is set aside).
  if (base && !isReadable(game, mine)) return { to: "take", backUp: "mine" };
  // Damaged here, then played on from nothing: this device's game lacks some
  // of what it once shared with the account.
  if (base && save.rev === rev && !hasStartedOver && game.onlyGrows) {
    const merged = game.merge?.(mine, theirs) ?? null;
    if (merged && !isSameGame(game, merged, mine))
      return { to: "merge", rev: rev + 1, merged };
  }
  // Only this device moved on.
  if (base && save.rev === rev) return { to: "put", rev: rev + 1 };
  if (isSameGame(game, mine, theirs)) return { to: "take" };
  // Only the account moved on.
  if (isMineSame) return { to: "take" };
  // The first time this device meets the account, or it started over.
  if (isEmptyHere && (!base || !hasStartedOver)) return { to: "take" };
  if (isEmptyThere) return { to: "put", rev: save.rev + 1 };
  // Both moved on.
  const merged = game.merge?.(mine, theirs) ?? null;
  if (merged) return { to: "merge", rev: save.rev + 1, merged };
  const here = progressOf(game, mine);
  const there = progressOf(game, theirs);
  const isMineKept =
    here !== there
      ? here > there
      : (changedAt ?? 0) > (save.at ?? Number.POSITIVE_INFINITY);
  return isMineKept
    ? { to: "put", rev: save.rev + 1, backUp: "theirs" }
    : { to: "take", backUp: "mine" };
}
