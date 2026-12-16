/**
 * A duel as a battle: another player's deck, flown by the computer. In the
 * save it is an ordinary Practice `Match` with that faction's lieutenant
 * standing in, so nothing about the save changes; who it really is against
 * is in the duels key (./record.ts), tied to it by the battle's seed. Without
 * that key it simply plays on as Practice.
 */

import { newBattle } from "../battle/engine";
import type { CardId, FactionId } from "../battle/types";

import { commanderById, surnameOf } from "../commander/commanders";
import type { DeckRef } from "../deck/choices";
import type { Match } from "../match";
import { finishMatch } from "../ranked/finish";
import { LIEUTENANTS, sharpnessAt } from "../ranked/ranks";
import type { SaveData } from "../save";
import { addScrap } from "../tree/tree";
import { TROPHIES } from "../walker/trophies";
import { callsignOf } from "./callsigns";
import type { DuelFoe } from "./deck";
import { type Duels, withDuel } from "./record";

const DAY_MS = 86_400_000;

/**
 * Your deck against theirs exactly as they built it, played as sharply as
 * the ladder plays at their rank (the Walker's hull included).
 */
export function duelMatch(
  seed: number,
  slot: DeckRef,
  deck: readonly CardId[],
  faction: FactionId,
  foe: DuelFoe
): Match {
  const { noise, isSharp, walkerHull } = sharpnessAt(foe.rank);
  const decks = { player: [...deck], enemy: [...foe.cards] };
  return {
    commander: LIEUTENANTS[foe.faction],
    slot,
    mode: "practice",
    noise,
    ...(isSharp ? { isSharp } : {}),
    decks,
    battle: newBattle(seed >>> 0, {
      decks,
      factions: { player: faction, enemy: foe.faction },
      walkerHull: { enemy: walkerHull },
      steady: { player: true },
    }),
  };
}

/** Who `match` is a duel against, or null when it isn't one. */
export function duelFoeOf(match: Match | null, duels: Duels): DuelFoe | null {
  return match?.mode === "practice" && duels.foe?.seed === match.battle.seed
    ? duels.foe.foe
    : null;
}

/** "Built by another player", or that it is a house deck. */
export function duelNote(foe: DuelFoe): string {
  return foe.id === null
    ? "A house deck: we built this one. The computer flies it."
    : "Another player built this deck. The computer flies it.";
}

/** What their Walker wears, in words ("Wears Brix's magnet arm"). */
export function wearsLine(foe: DuelFoe): string | null {
  return foe.trophy
    ? `Wears ${surnameOf(commanderById(foe.trophy))}'s ${TROPHIES[foe.trophy].name.toLowerCase()}`
    : null;
}

export interface FinishedDuel {
  save: SaveData;
  duels: Duels;
  foe: DuelFoe;
  isWin: boolean;
  scrap: number;
}

/** How a duel went, for the Duels screen. */
export interface DuelResult {
  callsign: string;
  isWin: boolean;
  scrap: number;
}

export const resultOf = (done: FinishedDuel): DuelResult => ({
  callsign: callsignOf(done.foe.callsign),
  isWin: done.isWin,
  scrap: done.scrap,
});

/**
 * The duel in `save` is over. It counts on your totals and on the deck you
 * brought, like any battle, and never on a ladder, a commander's record or
 * what a commander remembers: the lieutenant only stood in. Null when the
 * battle isn't a duel.
 */
export function finishDuel(
  save: SaveData,
  duels: Duels,
  isWin: boolean,
  now: number
): FinishedDuel | null {
  const foe = duelFoeOf(save.match, duels);
  const faction = save.match?.battle.sides.player.faction;
  if (!foe || !faction) return null;
  const done = withDuel(duels, isWin, Math.floor(now / DAY_MS));
  return {
    save: {
      ...finishMatch(save, isWin).save,
      vs: save.vs,
      rivals: save.rivals,
      trees: addScrap(save.trees, faction, done.scrap),
    },
    duels: done.duels,
    foe,
    isWin,
    scrap: done.scrap,
  };
}
