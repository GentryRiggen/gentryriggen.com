/**
 * What a battle remembers of itself (0.60.0), kept with it in the save: your
 * longest chain and the hits you took. The result screen shows both, so a
 * reload half way no longer forgets them. Pure.
 */

import type { LinkId } from "./chain";
import type { Hit } from "./hitLog";

export interface BattleLog {
  /** Your longest chain, the link that made it, and the round. */
  chain: { count: number; id: LinkId; round: number } | null;
  /** The hits your side took, in order. */
  hits: readonly Hit[];
}

export const NO_LOG: BattleLog = { chain: null, hits: [] };

/** More hits than any battle has: an old one falls off the front. */
export const MAX_HITS = 200;

/** `log` with one move in. The same object when the move added nothing. */
export function logMove(
  log: BattleLog,
  move: {
    best: { count: number; id: LinkId } | null;
    hits: readonly Hit[];
    round: number;
  }
): BattleLog {
  const { best, hits, round } = move;
  const isLonger = best !== null && best.count > (log.chain?.count ?? 0);
  if (!isLonger && hits.length === 0) return log;
  return {
    chain: isLonger ? { ...best, round } : log.chain,
    hits: hits.length ? [...log.hits, ...hits].slice(-MAX_HITS) : log.hits,
  };
}

/** `log` as it was when `round` began: that turn is played again. */
export function logBefore(log: BattleLog, round: number): BattleLog {
  return {
    chain: log.chain && log.chain.round < round ? log.chain : null,
    hits: log.hits.filter((hit) => hit.round < round),
  };
}
