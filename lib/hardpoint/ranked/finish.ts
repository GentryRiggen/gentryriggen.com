/**
 * The battle in progress is over (0.13.0): the result goes on your totals,
 * your record against that commander and the deck you brought, and, for a
 * ranked battle, on that faction's ladder (0.15.0), which may unlock a
 * faction, Scrap into that faction's tree (0.17.0) and its peak this
 * season (0.21.0). The commander remembers how it ended (0.27.0). Practice
 * pays no Scrap, nor does a battle given up
 * before it was over (0.23.2). Pure, so the screens and the tests share it.
 */

import { mixSeed, mulberry32 } from "../battle/rng";
import { remember } from "../commander/rivals";
import { isStarterRef } from "../deck/choices";
import { withResult } from "../match";
import type { FactionId } from "../battle/types";
import type { SaveData } from "../save";
import { notePeak } from "../seasons/seasons";
import { type ScrapPay, scrapFor } from "../tree/scrap";
import { addScrap } from "../tree/tree";
import { type CareerOutcome, applyRanked } from "./career";

/** The Scrap a ranked battle paid, for the result card's count-up. */
export interface ScrapGain extends ScrapPay {
  faction: FactionId;
  /** The faction's Scrap with this pay in. */
  total: number;
}

export interface Finished {
  save: SaveData;
  /** What the ladder did (ranked battles only), for the result card. */
  outcome: CareerOutcome | null;
  /** The Scrap it paid (ranked battles only). */
  scrap: ScrapGain | null;
}

export interface FinishOptions {
  /**
   * You gave it up before it was over (the in-battle Give up, or Forfeit
   * on the title): it counts as a loss but pays no Scrap.
   */
  isGivenUp?: boolean;
}

export function finishMatch(
  save: SaveData,
  isWin: boolean,
  { isGivenUp = false }: FinishOptions = {}
): Finished {
  const match = save.match;
  if (!match) return { save, outcome: null, scrap: null };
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
  let trees = save.trees;
  let scrap: ScrapGain | null = null;
  let seasons = save.seasons;
  if (match.mode === "ranked" && ladder) {
    const random = mulberry32(mixSeed(match.battle.seed, match.battle.round));
    const ranked = applyRanked(career, ladder, isWin, vs, random);
    career = ranked.career;
    outcome = ranked.outcome;
    // The bonus comes once per rank: losing on purpose to be promoted
    // again pays nothing extra.
    const isNewBest = outcome.after.rank > outcome.before.bestRank;
    const pay = scrapFor(
      isWin,
      isNewBest ? outcome.after.rank : null,
      isGivenUp
    );
    trees = addScrap(trees, ladder, pay.base + pay.bonus);
    scrap = { ...pay, faction: ladder, total: trees[ladder].scrap };
    seasons = notePeak(seasons, ladder, outcome.after.rank);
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
      rivals: remember(save.rivals, match.commander, {
        isWin,
        blow: isGivenUp ? "gaveUp" : (match.blow ?? null),
        rounds: match.battle.round,
        chain: match.log?.chain?.count,
      }),
      decks,
      career,
      trees,
      seasons,
      match: null,
    },
    outcome,
    scrap,
  };
}
