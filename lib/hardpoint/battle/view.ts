import { UNITS } from "./cards";
import type { Perks } from "./perks";
import type {
  BattleState,
  Lane,
  Card,
  Mech,
  Side,
  SideState,
  Upgrades,
} from "./types";

/**
 * A face-down enemy mech: only its cost, its upgrade badges (Legs too) and
 * identity for animation show.
 */
export interface HiddenMech extends Upgrades {
  uid: number;
  hidden: true;
  cost: number;
}

export type SeenMech = Mech | HiddenMech;

export interface SideView {
  walker: number;
  walkerMax: number;
  power: number;
  maxPower: number;
  turnsTaken: number;
  /** Your own hand; `null` for the opponent's. */
  hand: Card[] | null;
  handCount: number;
  /** Deck order is secret even from its owner. */
  deckCount: number;
  board: (SeenMech | null)[];
  fatigue: number;
  gunUsed: boolean;
  lost: number;
  /** Orders played: face-up to both sides. */
  discard: Card[];
  /** Module hooks: public, like the modules themselves (0.10.0). */
  perks: Perks;
  /** Walker hits still to be prevented (Scrap Shield). */
  shield: number;
  /** Fired a shot this turn (Hot Barrels). */
  hasFired: boolean;
  /** The lane this side watches (Intel Feed), or null. */
  watchLane: Lane | null;
}

/** What one side can see. The AI decides from this and nothing else. */
export interface BattleView {
  me: Side;
  round: number;
  active: Side;
  winner: Side | null;
  sides: Record<Side, SideView>;
}

export function isHidden(mech: SeenMech): mech is HiddenMech {
  return "hidden" in mech;
}

/** A Stalker the opponent hasn't found: to them its slot is empty. */
export function isUnseen(mech: Mech): boolean {
  return UNITS[mech.unit].stealth && !mech.revealed;
}

export function otherSide(side: Side): Side {
  return side === "player" ? "enemy" : "player";
}

function sideView(side: SideState, isMine: boolean): SideView {
  return {
    walker: side.walker,
    walkerMax: side.walkerMax,
    power: side.power,
    maxPower: side.maxPower,
    turnsTaken: side.turnsTaken,
    hand: isMine ? side.hand.map((card) => ({ ...card })) : null,
    handCount: side.hand.length,
    deckCount: side.deck.length,
    board: side.board.map((mech) => {
      if (!mech) return null;
      if (isMine || mech.revealed) return { ...mech };
      // Truly hidden: not even a cost shows.
      if (isUnseen(mech)) return null;
      return {
        uid: mech.uid,
        hidden: true,
        cost: UNITS[mech.unit].cost,
        guns: mech.guns,
        plating: mech.plating,
        legs: mech.legs,
      };
    }),
    fatigue: side.fatigue,
    gunUsed: side.gunUsed,
    lost: side.lost,
    discard: side.discard.map((card) => ({ ...card })),
    perks: { ...side.perks },
    shield: side.shield,
    hasFired: side.hasFired,
    watchLane: side.watchLane,
  };
}

/**
 * Redacts `state` for `side`: the opponent's face-down mechs become cost
 * only, their unseen Stalkers become empty slots, the opponent's hand
 * becomes a count and both decks become counts. Played orders (the discard
 * piles) are face-up for both. A face-up mech shows whether it is jammed
 * (an EMP is public); a face-down card never is (only a revealed mech can
 * be jammed).
 */
export function publicView(state: BattleState, side: Side): BattleView {
  const foe = otherSide(side);
  return {
    me: side,
    round: state.round,
    active: state.active,
    winner: state.winner,
    sides: {
      [side]: sideView(state.sides[side], true),
      [foe]: sideView(state.sides[foe], false),
    } as Record<Side, SideView>,
  };
}
