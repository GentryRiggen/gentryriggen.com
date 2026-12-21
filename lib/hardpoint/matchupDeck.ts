/**
 * Your deck at the matchup (0.82.0): the battle is built when you tap
 * Fight, so the matchup already holds it. Changing deck there builds it
 * again with the new one, from the same seed, before anyone has moved.
 * Pure: the screen commits what it returns.
 */

import { activeFaction } from "./active";
import type { CommanderId } from "./commander/commanders";
import { type DeckRef, choiceOf } from "./deck/choices";
import type { DuelFoe } from "./duel/deck";
import { duelMatch } from "./duel/match";
import { type Match, type MatchFoe, startMatch } from "./match";
import { nextFoe } from "./ranked/career";
import { parAt } from "./ranked/par";
import { sharpnessAt } from "./ranked/ranks";
import { withBattle } from "./retry";
import type { SaveData } from "./save";
import { ownedArsenals } from "./tree/tree";

/**
 * Your next ranked opponent playing your selected deck: the bag's faction,
 * the commander your rank meets there, as sharp as your rank, with a deck
 * as heavy as your rank's (`parAt`).
 */
export function rankedFoe(save: SaveData): {
  id: CommanderId;
  foe: MatchFoe;
} {
  const faction = activeFaction(save);
  const rank = save.career.ladders[faction].rank;
  const { noise, isSharp, walkerHull } = sharpnessAt(rank);
  return {
    id: nextFoe(save.career, faction, save.vs),
    foe: { noise, isSharp, walkerHull, clearance: parAt(rank) },
  };
}

/**
 * Nobody has moved yet: the battle is as it was dealt. Every move is kept
 * in the log's `acts`, so an order played on the first turn, which leaves
 * the board empty, counts too (a log without `acts` is an older battle's).
 */
function isUntouched(match: Match): boolean {
  const { battle, log } = match;
  return (
    (log === undefined || log.acts === "") &&
    battle.round === 1 &&
    battle.active === "player" &&
    battle.winner === null &&
    battle.sides.player.board.every((mech) => mech === null)
  );
}

/**
 * Can the matchup offer a change of deck? Not in training: its deck is
 * the lessons' own (`trainingDeck`), never one of yours.
 */
export function canChangeDeck(match: Match | null): boolean {
  return (
    match !== null &&
    match.mode !== "drill" &&
    // A Scrapyard battle is the run's deck (0.89.0).
    match.mode !== "draft" &&
    isUntouched(match)
  );
}

/**
 * `save` with the battle at the matchup played with deck `ref` instead,
 * which also becomes your selected deck (as picking it anywhere does);
 * null when it can't change (no battle, training, already begun, a deck
 * that isn't ready or yours). Same seed, so nothing else is redealt:
 * - Practice: the same commander.
 * - Ranked: the opponent your new deck's ladder meets (`rankedFoe`). The
 *   bag's faction stays, but your rank on another ladder may bring its
 *   leader in place of the lieutenant, and sets how sharp they are.
 * - A duel (`duel`, the foe it is against): the same shared deck, and the
 *   same seed keeps the duels record tied to it (`duelFoeOf`).
 */
export function withMatchupDeck(
  save: SaveData,
  ref: DeckRef,
  duel: DuelFoe | null = null
): SaveData | null {
  const { match } = save;
  if (!match || !canChangeDeck(match)) return null;
  const choice = choiceOf(
    save.decks,
    save.career,
    ref,
    ownedArsenals(save.trees)
  );
  if (!choice?.isReady) return null;
  const picked: SaveData = { ...save, selectedDeck: ref };
  const { seed } = match.battle;
  const { cards, faction } = choice;
  if (duel) {
    return {
      ...picked,
      match: duelMatch(seed, ref, cards, faction, duel),
    };
  }
  // Ranked follows the new deck's ladder, as the rank screen's picker does.
  const foe = match.mode === "ranked" ? rankedFoe(picked) : null;
  const built = foe
    ? startMatch(seed, foe.id, ref, cards, faction, "ranked", foe.foe)
    : startMatch(seed, match.commander, ref, cards, faction);
  // A new battle notes its first turn, as Fight's does.
  const next = withBattle(built, built.battle);
  return { ...picked, match: next };
}
