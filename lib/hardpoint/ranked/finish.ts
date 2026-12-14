/**
 * The battle in progress is over (0.13.0): the result goes on your totals,
 * your record against that commander and the deck you brought, and, for a
 * ranked battle, on that faction's ladder (0.15.0), which may unlock a
 * faction or open its deck editing. Pure, so the screens and the tests
 * share it.
 */

import { mixSeed, mulberry32 } from "../battle/rng";
import { isStarterRef } from "../deck/choices";
import { withResult } from "../match";
import type { SaveData } from "../save";
import { type CareerOutcome, applyRanked } from "./career";

export interface Finished {
  save: SaveData;
  /** What the ladder did (ranked battles only), for the result card. */
  outcome: CareerOutcome | null;
}

export function finishMatch(save: SaveData, isWin: boolean): Finished {
  const match = save.match;
  if (!match) return { save, outcome: null };
  const ref = match.slot;
  const decks = save.decks.map((deck, i) =>
    i === ref ? { ...deck, record: withResult(deck.record, isWin) } : deck
  );
  let career = save.career;
  if (isStarterRef(ref)) {
    career = {
      ...career,
      starters: {
        ...career.starters,
        [ref]: withResult(career.starters[ref], isWin),
      },
    };
  }
  const vs = {
    ...save.vs,
    [match.commander]: withResult(save.vs[match.commander], isWin),
  };
  const ladder =
    match.ladder ?? match.battle.sides.player.faction ?? career.first;
  let outcome: CareerOutcome | null = null;
  if (match.mode === "ranked" && ladder) {
    const random = mulberry32(mixSeed(match.battle.seed, match.battle.round));
    const ranked = applyRanked(career, ladder, isWin, vs, random);
    career = ranked.career;
    outcome = ranked.outcome;
  }
  return {
    save: {
      ...save,
      stats: {
        ...save.stats,
        wins: save.stats.wins + (isWin ? 1 : 0),
        losses: save.stats.losses + (isWin ? 0 : 1),
      },
      vs,
      decks,
      career,
      match: null,
    },
    outcome,
  };
}
