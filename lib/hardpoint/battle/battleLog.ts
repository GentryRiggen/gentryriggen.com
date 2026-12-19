/**
 * What a battle remembers of itself (0.60.0), kept with it in the save: your
 * longest chain and the hits you took. The result screen shows both, so a
 * reload half way no longer forgets them. Since 0.80.0 it also keeps what
 * your cards did (`tally`, ../service/tally.ts), for their service records
 * and contracts. Since 0.81.0 it also keeps every move of both sides
 * (`acts`, ../telemetry/codec.ts), so a finished battle can be recorded and
 * played again. Pure.
 */

import {
  type BattleTally,
  NO_TALLY,
  type PlayedAction,
  tallyMove,
} from "../service/tally";
import { actsBefore, withAction } from "../telemetry/codec";
import type { LinkId } from "./chain";
import type { Hit } from "./hitLog";

export interface BattleLog {
  /** Your longest chain, the link that made it, and the round. */
  chain: { count: number; id: LinkId; round: number } | null;
  /** The hits your side took, in order. */
  hits: readonly Hit[];
  /** What your cards did (0.80.0): plays, kills, Walker damage. */
  tally: BattleTally;
  /**
   * Every move so far, both sides (0.81.0, ../telemetry/codec.ts). Missing
   * on a battle begun before, or one whose moves could no longer all be
   * kept: such a battle is never recorded.
   */
  acts?: string;
}

export const NO_LOG: BattleLog = {
  chain: null,
  hits: [],
  tally: NO_TALLY,
  acts: "",
};

/** More hits than any battle has: an old one falls off the front. */
export const MAX_HITS = 200;

/** `log` with one move in. The same object when the move added nothing. */
export function logMove(
  log: BattleLog,
  move: {
    best: { count: number; id: LinkId } | null;
    hits: readonly Hit[];
    round: number;
    /** The action itself, for the tally (your actions only count). */
    played?: PlayedAction;
  }
): BattleLog {
  const { best, hits, round, played } = move;
  const isLonger = best !== null && best.count > (log.chain?.count ?? 0);
  const tally = played ? tallyMove(log.tally, played) : log.tally;
  const acts = played ? withAction(log.acts, played.action) : log.acts;
  if (
    !isLonger &&
    hits.length === 0 &&
    tally === log.tally &&
    acts === log.acts
  ) {
    return log;
  }
  return {
    chain: isLonger ? { ...best, round } : log.chain,
    hits: hits.length ? [...log.hits, ...hits].slice(-MAX_HITS) : log.hits,
    tally,
    ...(acts !== undefined ? { acts } : {}),
  };
}

/**
 * `log` as it was when `round` began: that turn is played again. The tally
 * stays as it is: a turn is only tried again in training and Practice,
 * where nothing reads it. The moves are cut back to that turn's start, so
 * the record still plays the battle that was fought (0.81.0).
 */
export function logBefore(log: BattleLog, round: number): BattleLog {
  const acts = actsBefore(log.acts, round);
  return {
    chain: log.chain && log.chain.round < round ? log.chain : null,
    hits: log.hits.filter((hit) => hit.round < round),
    tally: log.tally,
    ...(acts !== undefined ? { acts } : {}),
  };
}
