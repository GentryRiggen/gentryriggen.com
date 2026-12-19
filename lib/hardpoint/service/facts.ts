/**
 * What a finished battle comes to (0.80.0), for contracts: read from the
 * battle's tally (./tally.ts) and its final state. Pure.
 */

import { isOrder } from "../battle/cards";
import type { CardId, FactionId } from "../battle/types";
import type { Match } from "../match";
import { NO_TALLY } from "./tally";

/** The battles contracts count: ranked, or a duel. */
export type FactsMode = "ranked" | "duel";

export interface BattleFacts {
  isWin: boolean;
  mode: FactsMode;
  /** The faction you fought for, and theirs (null: no trait). */
  faction: FactionId | null;
  foe: FactionId | null;
  /** Enemy mechs destroyed, and damage dealt to their Walker. */
  kills: number;
  walker: number;
  /** Orders played and mechs put down. */
  orders: number;
  mechs: number;
  /** Your Walker's hull at the end, and its most. */
  hull: number;
  hullMax: number;
  /** Your longest chain (0 for none). */
  chain: number;
}

export function battleFacts(
  match: Match,
  isWin: boolean,
  mode: FactsMode
): BattleFacts {
  const tally = match.log?.tally ?? NO_TALLY;
  let orders = 0;
  let mechs = 0;
  for (const id of Object.keys(tally.cards) as CardId[]) {
    const plays = tally.cards[id]?.p ?? 0;
    if (isOrder(id)) orders += plays;
    else mechs += plays;
  }
  const { player, enemy } = match.battle.sides;
  return {
    isWin,
    mode,
    faction: player.faction,
    foe: enemy.faction,
    kills: tally.kills,
    walker: tally.walker,
    orders,
    mechs,
    hull: player.walker,
    hullMax: player.walkerMax,
    chain: match.log?.chain?.count ?? 0,
  };
}
