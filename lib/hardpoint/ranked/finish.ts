/**
 * The battle in progress is over (0.13.0): the result goes on your totals,
 * your record against that commander and the deck you brought, and, for a
 * ranked battle, on that faction's ladder (0.15.0), which may unlock a
 * faction, your Scrap (0.17.0) and its peak this
 * season (0.21.0). The commander remembers how it ended (0.27.0). Practice
 * pays no Scrap, nor does a battle given up
 * before it was over (0.23.2). A ranked battle adds to your cards' service
 * and moves your contracts (0.80.0, ../rewards.ts). Pure, so the screens and
 * the tests share it.
 */

import { mixSeed, mulberry32 } from "../battle/rng";
import { remember } from "../commander/rivals";
import { isStarterRef } from "../deck/choices";
import { fileOf } from "../file/file";
import { medalsWon } from "../file/medals";
import { withResult } from "../match";
import type { FactionId } from "../battle/types";
import {
  NO_REWARDS,
  type Rewards,
  areContractsOpen,
  withRewards,
} from "../rewards";
import type { SaveData } from "../save";
import { notePeak } from "../seasons/seasons";
import { type ScrapPay, paid, scrapFor } from "../tree/scrap";
import { type CareerOutcome, applyRanked } from "./career";

/** The Scrap a ranked battle paid, for the result card's count-up. */
export interface ScrapGain extends ScrapPay {
  /** The faction that fought for it (the Scrap is everyone's). */
  faction: FactionId;
  /** Your Scrap with this pay in. */
  total: number;
}

export interface Finished {
  save: SaveData;
  /** What the ladder did (ranked battles only), for the result card. */
  outcome: CareerOutcome | null;
  /** The Scrap it paid (ranked battles only). */
  scrap: ScrapGain | null;
  /**
   * What else it paid (0.80.0): contracts moved, their Scrap (already in
   * `save.scrap`, not in `scrap`) and promoted cards. Empty but for ranked.
   */
  rewards: Rewards;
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
  if (!match) return { save, outcome: null, scrap: null, rewards: NO_REWARDS };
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
  let total = save.scrap;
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
    total += paid(pay);
    scrap = { ...pay, faction: ladder, total };
    seasons = notePeak(seasons, ladder, outcome.after.rank);
  }
  const finished: SaveData = {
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
    scrap: total,
    seasons,
    match: null,
  };
  if (match.mode !== "ranked") {
    return { save: finished, outcome, scrap, rewards: NO_REWARDS };
  }
  const served = withRewards(finished, match, "ranked", isWin, {
    isGivenUp,
    hasContracts: areContractsOpen(save),
  });
  // Duels don't move in a ranked battle, so any count of them will do.
  const medals = medalsWon(fileOf(save, 0), fileOf(served.save, 0));
  const rewards = { ...served.rewards, medals };
  return { save: served.save, outcome, scrap, rewards };
}
