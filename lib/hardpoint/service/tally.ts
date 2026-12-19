/**
 * What your cards did in one battle (0.77.0): kept with the battle's log
 * (../battle/battleLog.ts) by `tallyMove`, one action at a time. Only your
 * own actions count. A card is the deck card that acted: the mech deployed,
 * the order played, the mech that fired or stepped. The Walker's gun and an
 * Overdrive belong to no card, so their kills count only in the totals.
 * Pure.
 */

import type { Action, BattleEvent, BattleState, CardId } from "../battle/types";

/** One card's service: plays (deployed or played) and kills. */
export interface CardService {
  p: number;
  k: number;
}

/** Service by card id. */
export type ServiceByCard = Partial<Record<CardId, CardService>>;

export interface BattleTally {
  /** Each of your cards that did something this battle. */
  cards: ServiceByCard;
  /** Enemy mechs destroyed on your actions, by any card or none. */
  kills: number;
  /** Damage dealt to the enemy Walker on your actions. */
  walker: number;
}

export const NO_TALLY: BattleTally = { cards: {}, kills: 0, walker: 0 };

/** One action as it was played: the state before, the action, its events. */
export interface PlayedAction {
  before: BattleState;
  action: Action;
  events: readonly BattleEvent[];
}

/** The deck card that acted, or null for the Walker's gun and the rest. */
function actingCard({ before, action }: PlayedAction): CardId | null {
  const me = before.sides.player;
  switch (action.type) {
    case "deploy":
    case "order":
      return me.hand.find((card) => card.uid === action.card)?.unit ?? null;
    case "attack":
    case "move":
      return me.board[action.from]?.unit ?? null;
    default:
      return null;
  }
}

/** The enemy Walker's hull lost over `events`, from `start`. */
function walkerDamage(start: number, events: readonly BattleEvent[]): number {
  let hull = start;
  let dealt = 0;
  for (const event of events) {
    if (event.type !== "walkerHit" || event.side !== "enemy") continue;
    dealt += Math.max(0, hull - event.hull);
    hull = event.hull;
  }
  return dealt;
}

/** `tally` with `played` in. The same object when it added nothing. */
export function tallyMove(
  tally: BattleTally,
  played: PlayedAction
): BattleTally {
  const { before, action, events } = played;
  if (before.active !== "player") return tally;
  const card = actingCard(played);
  const isPlay =
    card !== null && (action.type === "deploy" || action.type === "order");
  const kills = events.filter(
    (event) => event.type === "destroy" && event.side === "enemy"
  ).length;
  const walker = walkerDamage(before.sides.enemy.walker, events);
  const credited = card !== null && (isPlay || kills > 0);
  if (!credited && kills === 0 && walker === 0) return tally;
  let cards = tally.cards;
  if (credited) {
    const was = cards[card] ?? { p: 0, k: 0 };
    cards = {
      ...cards,
      [card]: { p: was.p + (isPlay ? 1 : 0), k: was.k + kills },
    };
  }
  return {
    cards,
    kills: tally.kills + kills,
    walker: tally.walker + walker,
  };
}
