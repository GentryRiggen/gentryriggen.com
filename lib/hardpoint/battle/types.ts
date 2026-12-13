import type { Perks } from "./perks";

export type { Perks };

/**
 * Hardpoint battle model. Everything here is plain JSON: a battle is fully
 * determined by its seed and the actions taken, so it can be saved, replayed
 * and (later) played over the network.
 */

export type Side = "player" | "enemy";

export type UnitId =
  | "scout"
  | "decoy"
  | "brawler"
  | "lancer"
  | "artillery"
  | "stalker"
  | "dronebay"
  | "spotter"
  | "strider";

/**
 * One-shot tactic cards (0.9.0): played from the hand for power, they
 * resolve at once and go to the discard pile. No body, no upgrades.
 */
export type OrderId = "scan" | "emp" | "fieldRepair" | "overcharge" | "barrage";

/** Anything a deck can hold: a mech or an order. */
export type CardId = UnitId | OrderId;

/**
 * A card's doctrine (0.12.0): a deck may use at most two, and Neutral
 * cards don't count.
 */
export type Doctrine = "assault" | "shadow" | "siege" | "neutral";

/**
 * A slot on one side's 3x2 grid. Front row is 0..2, back row 3..5; the lane
 * is `slot % 3`. Lane 0 is the left lane for both sides.
 */
export type SlotIndex = 0 | 1 | 2 | 3 | 4 | 5;

export type Lane = 0 | 1 | 2;

/**
 * Upgrade steps a card carries from the run into battle (0 = none). Guns add
 * attack, Plating adds hull, Legs (one step) let it move one slot a turn;
 * `UPGRADES` in cards.ts holds the numbers.
 */
export interface Upgrades {
  guns: number;
  plating: number;
  legs: number;
}

/** An upgrade track. */
export type Track = keyof Upgrades;

/**
 * What a deck is made of before a battle deals it: a card and its upgrades.
 * `unit` names an order too (the field kept its name so older saves read
 * as they are); an order's upgrades are always 0.
 */
export interface CardSpec extends Upgrades {
  unit: CardId;
}

export interface Card extends CardSpec {
  uid: number;
}

/** A mech on the board. Its stats come from its card, upgrades included. */
export interface Mech extends Upgrades {
  uid: number;
  unit: UnitId;
  atk: number;
  maxHull: number;
  hull: number;
  /**
   * Face-up to the opponent, for good. A Stalker that isn't revealed is
   * truly hidden: its slot looks empty to the opponent.
   */
  revealed: boolean;
  /** Deployed this turn: can't attack until its side's next turn. */
  deployedThisTurn: boolean;
  hasAttacked: boolean;
  /** Took its Legs step this turn (added in 0.7.0). */
  hasMoved: boolean;
  /**
   * Hit by an EMP (0.9.0): it can't attack, move or return fire until the
   * end of its owner's next turn.
   */
  jammed: boolean;
  /** Overcharge (0.9.0): extra attack on its next shot this turn. */
  boost: number;
}

/** Six slots, `null` when empty. */
export type Board = (Mech | null)[];

export interface SideState {
  walker: number;
  walkerMax: number;
  power: number;
  maxPower: number;
  /** Turns this side has started (1 on its first turn). */
  turnsTaken: number;
  /** Top of the deck is index 0. */
  deck: Card[];
  hand: Card[];
  board: Board;
  /** Damage the next empty-deck draw deals to this side's own Walker. */
  fatigue: number;
  gunUsed: boolean;
  /** This side's mechs destroyed so far (decoys included). */
  lost: number;
  /** Orders played, oldest first: face-up to both sides (0.9.0). */
  discard: Card[];
  /** This side's module hooks, public to both sides (0.10.0). */
  perks: Perks;
  /** Walker hits still to be prevented (Scrap Shield). */
  shield: number;
  /** Fired a mech's shot this turn (Hot Barrels counts the first). */
  hasFired: boolean;
  /** The enemy lane this side watches (Intel Feed), or null. */
  watchLane: Lane | null;
}

export interface BattleState {
  seed: number;
  /** Round number: both sides move once per round, the player first. */
  round: number;
  active: Side;
  sides: Record<Side, SideState>;
  winner: Side | null;
}

export type Target = { kind: "mech"; slot: SlotIndex } | { kind: "walker" };

/**
 * What an order aims at. Whose mech or Walker comes from the order
 * (`ORDERS[id].aim`): an EMP's mech is the enemy's, a Field Repair's yours.
 */
export type OrderTarget = Target | { kind: "lane"; lane: Lane };

export type Action =
  | { type: "deploy"; card: number; slot: SlotIndex }
  | { type: "attack"; from: SlotIndex; target: Target }
  | { type: "gun"; slot: SlotIndex }
  /** A mech with Legs steps to an adjacent empty slot of its own. */
  | { type: "move"; from: SlotIndex; to: SlotIndex }
  /** Plays an order card from the hand at a target (0.9.0). */
  | { type: "order"; card: number; target: OrderTarget }
  | { type: "end" };

/**
 * What happened, in order, for the board to animate. `side` is always the
 * owner of the thing the event is about (the hit mech's side for `hit`, the
 * firing side for `attack`).
 */
export type BattleEvent =
  | { type: "turnStart"; side: Side; round: number; power: number }
  | { type: "draw"; side: Side; card: Card }
  | { type: "burn"; side: Side; card: Card }
  | { type: "fatigue"; side: Side; damage: number }
  | { type: "deploy"; side: Side; slot: SlotIndex; uid: number }
  /**
   * A mech of `side` stepped from `from` to `to`. Always sent; the board only
   * animates it when the viewer can see the mech (never an unseen Stalker).
   */
  | { type: "move"; side: Side; from: SlotIndex; to: SlotIndex; uid: number }
  | {
      type: "attack";
      side: Side;
      from: SlotIndex | "walker";
      target: Target;
      damage: number;
    }
  | { type: "hit"; side: Side; slot: SlotIndex; damage: number; hull: number }
  | {
      type: "returnFire";
      side: Side;
      from: SlotIndex;
      to: SlotIndex;
      damage: number;
    }
  | { type: "reveal"; side: Side; slot: SlotIndex; unit: UnitId }
  /**
   * A mech deployed by `side` at `slot` looked down its lane at the enemy:
   * "lane" (a Spotter: every enemy mech there shows) or "stealth" (a Scout
   * sensing Stalkers; only sent when it found one).
   */
  | {
      type: "scan";
      side: Side;
      slot: SlotIndex;
      lane: Lane;
      kind: "lane" | "stealth";
    }
  /**
   * `side`'s attack from `from` ran into a hidden Stalker in `lane` (it
   * guards, or blocks a shot at the Walker). The shot is spent (the mech
   * has attacked this turn) and the Stalker is revealed (its own reveal
   * events follow).
   */
  | { type: "blocked"; side: Side; from: SlotIndex; lane: Lane }
  | { type: "destroy"; side: Side; slot: SlotIndex; unit: UnitId }
  | { type: "walkerHit"; side: Side; damage: number; hull: number }
  /**
   * `side` played an order, face-up for both sides. Its effects follow as
   * their own events (reveals, a draw, hits, a repair).
   */
  | { type: "order"; side: Side; card: Card; target: OrderTarget }
  /** A Field Repair mended `side`'s mech (or Walker) by `amount`. */
  | {
      type: "repair";
      side: Side;
      target: Target;
      amount: number;
      hull: number;
    }
  /** `side`'s Walker shield took a hit for it (Scrap Shield). */
  | { type: "shield"; side: Side; prevented: number }
  /** `side` gained power from a destroyed enemy mech (Salvage Rig). */
  | { type: "salvage"; side: Side; power: number }
  /**
   * An enemy mech entered the lane `side` watches (Intel Feed): its reveal
   * event follows.
   */
  | { type: "intel"; side: Side; lane: Lane }
  | { type: "win"; side: Side };

export interface ApplyResult {
  state: BattleState;
  events: BattleEvent[];
}
