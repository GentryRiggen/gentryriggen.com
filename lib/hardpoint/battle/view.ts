import { UNITS } from "./cards";
import { type OverdriveStatus, overdriveStatus } from "./overdrive";
import type {
  BattleState,
  Card,
  CardId,
  FactionId,
  Lane,
  Mech,
  Side,
  SideState,
} from "./types";

/**
 * A face-down enemy mech: only its cost and identity for animation show.
 * (Its Legs don't show: a Strider is a face-down 2 like a Spotter until
 * it steps.)
 */
export interface HiddenMech {
  uid: number;
  hidden: true;
  cost: number;
  /** A Ranging Shot's mark stays on it as it fades (public). */
  marked?: number;
}

export type SeenMech = Mech | HiddenMech;

export interface SideView {
  /** Its faction, public to both sides (0.14.0): it names the trait. */
  faction: FactionId | null;
  /** Hot Start's free attack is spent this turn (public: it was seen). */
  hotStartUsed: boolean;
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
  gunUsed: boolean;
  lost: number;
  /** Orders played and mechs lost: face-up to both sides. */
  discard: Card[];
  /** Its Overdrive, public to both sides (0.30.0). */
  overdrive: OverdriveStatus;
  /** All Eyes is on: its mechs can't be hit back this turn. */
  allEyes: boolean;
  /** Shots fired and mechs destroyed this turn: seen by both (0.38.0). */
  shots: number;
  kills: number;
  /** Lanes it has wired: your own only, always empty for the opponent. */
  wires: Lane[];
  /** Traps it has set (Rigged, Tripwire): how many is public, not where. */
  traps: number;
  /** Field kit cards it has shown this battle, public (0.97.0). */
  shown: readonly CardId[];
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

/**
 * A Stalker (or a Shade) the opponent hasn't found, or any face-down mech
 * under Lights Out: to them its slot is empty.
 */
export function isUnseen(mech: Mech): boolean {
  return !mech.revealed && (UNITS[mech.unit].stealth || mech.dark === true);
}

export function otherSide(side: Side): Side {
  return side === "player" ? "enemy" : "player";
}

function sideView(side: SideState, isMine: boolean): SideView {
  return {
    faction: side.faction,
    hotStartUsed: side.hotStartUsed,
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
      if (isMine) return { ...mech };
      if (mech.revealed) {
        const seen = { ...mech };
        // That it is rigged stays a secret.
        delete seen.rigged;
        return seen;
      }
      // Truly hidden: not even a cost shows.
      if (isUnseen(mech)) return null;
      return {
        uid: mech.uid,
        hidden: true,
        cost: UNITS[mech.unit].cost,
        ...(mech.marked ? { marked: mech.marked } : {}),
      };
    }),
    gunUsed: side.gunUsed,
    lost: side.lost,
    discard: side.discard.map((card) => ({ ...card })),
    overdrive: overdriveStatus(side),
    allEyes: side.allEyes === true,
    shots: side.shots ?? 0,
    kills: side.kills ?? 0,
    wires: isMine ? [...(side.wires ?? [])] : [],
    traps:
      (side.wires ?? []).length + side.board.filter((m) => m?.rigged).length,
    shown: [...(side.shown ?? [])],
  };
}

/**
 * Redacts `state` for `side`: the opponent's face-down mechs become cost
 * only (a mech that faded too), their unseen Stalkers become empty slots,
 * the opponent's hand becomes a count and both decks become counts. Played orders (the discard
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
