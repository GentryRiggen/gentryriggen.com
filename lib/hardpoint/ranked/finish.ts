/**
 * The battle in progress is over (0.13.0): the result goes on your totals,
 * your record against that commander and the deck slot you brought, and,
 * for a ranked battle, on the ladder. Pure, so the screens and the tests
 * share it.
 */

import { withResult } from "../match";
import type { SaveData } from "../save";
import { type RankOutcome, applyResult } from "./ranks";

export interface Finished {
  save: SaveData;
  /** What the ladder did (ranked battles only), for the result card. */
  outcome: RankOutcome | null;
}

export function finishMatch(save: SaveData, isWin: boolean): Finished {
  const match = save.match;
  if (!match) return { save, outcome: null };
  const decks = save.decks.map((deck, i) =>
    i === match.slot
      ? { ...deck, record: withResult(deck.record, isWin) }
      : deck
  );
  const outcome =
    match.mode === "ranked" ? applyResult(save.ranked, isWin) : null;
  return {
    save: {
      ...save,
      stats: {
        ...save.stats,
        wins: save.stats.wins + (isWin ? 1 : 0),
        losses: save.stats.losses + (isWin ? 0 : 1),
      },
      vs: {
        ...save.vs,
        [match.commander]: withResult(save.vs[match.commander], isWin),
      },
      decks,
      ranked: outcome?.after ?? save.ranked,
      match: null,
    },
    outcome,
  };
}
