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
  | "strider"
  | "militia"
  | "bulwark"
  | "mortar"
  | "shade"
  | "picket"
  // The Arsenal (0.22.0): each faction's two unique cards, bought in its
  // tree. Two are mechs, here, or orders, below.
  | "cathedral"
  | "wrecker"
  | "wraith"
  | "hunterKiller"
  // The combo cards (0.38.0), open to every deck of their faction.
  | "chainGun"
  | "scavenger"
  | "ripsaw"
  | "breacher"
  | "loader"
  | "grudge"
  | "sleeper"
  | "knife"
  | "fireControl"
  | "railGun"
  // The field kit (0.92.0), open to every deck of their faction.
  | "bastion"
  | "berserker"
  | "hotrod"
  | "ambusher"
  | "cutthroat"
  | "marksman"
  | "relay"
  | "medic";

/**
 * One-shot tactic cards (0.9.0): played from the hand for power, they
 * resolve at once and go to the discard pile. No body, no upgrades.
 */
export type OrderId =
  | "scan"
  | "emp"
  | "fieldRepair"
  | "overcharge"
  | "barrage"
  | "flare"
  // The Arsenal's orders (0.22.0).
  | "holdTheLine"
  | "allIn"
  | "blackout"
  | "orbitalLance"
  // The combo orders (0.38.0).
  | "getaway"
  | "rangingShot"
  | "rigged"
  | "turncoat"
  | "tripwire"
  | "rerun"
  // The field kit's orders (0.92.0).
  | "entrench"
  | "counterfire"
  | "nitro"
  | "smoke"
  | "reload"
  | "resupply";

/** Anything a deck can hold: a mech or an order. */
export type CardId = UnitId | OrderId;

/**
 * The four factions (0.14.0, replacing doctrines). A deck is one faction's
 * cards plus Neutral ones, and each side's faction gives it one trait.
 */
export type FactionId = "brass" | "rattlers" | "quiet" | "overwatch";

/** Where a card belongs: one faction's pool, or the Neutral core. */
export type CardFaction = FactionId | "neutral";

/**
 * A slot on one side's 3x2 grid. Front row is 0..2, back row 3..5; the lane
 * is `slot % 3`. Lane 0 is the left lane for both sides.
 */
export type SlotIndex = 0 | 1 | 2 | 3 | 4 | 5;

export type Lane = 0 | 1 | 2;

/**
 * A card in a deck or a hand. `unit` names an order too (the field kept
 * its name from when every card was a mech). What it does comes from its
 * card data: a Strider's Legs are built in (0.12.0; before that, Legs,
 * Guns and Plating were run upgrades).
 */
export interface Card {
  uid: number;
  unit: CardId;
}

/** A mech on the board. Its stats come from its card. */
export interface Mech {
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
  /** Took its Legs step this turn (a Strider; added in 0.7.0). */
  hasMoved: boolean;
  /**
   * Hit by an EMP (0.9.0): it can't attack, move or return fire until the
   * end of its owner's next turn.
   */
  jammed: boolean;
  /** Overcharge (0.9.0): extra attack on its next shot this turn. */
  boost: number;
  /**
   * Hit during its owner's current turn (0.14.0): a Quiet mech that wasn't
   * stays face-down for Fade. Cleared as its owner's turn starts.
   */
  hitThisTurn: boolean;
  /**
   * Hold the Line (0.22.0): the next hit on it does nothing. Lasts until
   * its owner's next turn starts. Missing in a battle saved before.
   */
  shielded?: boolean;
  /**
   * Lights Out (0.30.0): while face-down it is unseen, as a Stalker is.
   * Gone once it is revealed, or as its owner's next turn starts.
   */
  dark?: boolean;
  /** A Sleeper's extra attack for the turns it has waited (0.39.0). */
  charge?: number;
  /** Rigged: what destroys it is hit. Its owner's secret. */
  rigged?: boolean;
  /**
   * A Ranging Shot on it: the next hit does more. How many more times the
   * side that marked it may end its turn before the mark is gone.
   */
  marked?: number;
  /** Fire Control's light on it: their mechs hit it harder this turn. */
  lit?: boolean;
}

/** Six slots, `null` when empty. */
export type Board = (Mech | null)[];

export interface SideState {
  /**
   * Its faction (0.14.0), public to both sides: it names the trait this
   * side plays with. Null for no trait (a battle begun before factions).
   */
  faction: FactionId | null;
  /** Hot Start's free attack has been given this turn (Red Rattlers). */
  hotStartUsed: boolean;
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
  gunUsed: boolean;
  /** This side's mechs destroyed so far (decoys included). */
  lost: number;
  /**
   * Used cards, oldest first, face-up to both sides: orders played (0.9.0)
   * and mechs lost (0.47.0). They are the deck again once it runs out.
   */
  discard: Card[];
  /** Goes second with no extra power for it (training, 0.52.0). */
  evenStart?: boolean;
  /**
   * Overdrive (0.30.0, ./overdrive.ts). All missing until they happen, so
   * a battle saved before has its Overdrive waiting like any other.
   * `overdriveOff`: this battle has none (a drill). `overdriveSeen`: the
   * news that it is ready went out (once a battle).
   */
  overdriveOff?: boolean;
  overdriveUsed?: boolean;
  overdriveSeen?: boolean;
  /** All Eyes is on: nothing can hit this side's mechs back this turn. */
  allEyes?: boolean;
  /**
   * What it has done this turn (0.38.0, ./combo.ts), gone as the turn ends:
   * shots fired (the Walker's gun too) and enemy mechs destroyed. Missing
   * until there is one.
   */
  shots?: number;
  kills?: number;
  /** Enemy lanes it has wired (Tripwire, 0.39.0): its own secret. */
  wires?: Lane[];
  /**
   * The field kit cards it has shown the other side this battle (0.97.0),
   * in `FIELD_KIT` order: turned face-up, or played as an order. Public,
   * and kept for good: a reshuffle, a Fade or a Getaway doesn't take back
   * what was seen. Missing until there is one.
   */
  shown?: CardId[];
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
export type OrderTarget =
  | Target
  | { kind: "lane"; lane: Lane }
  /** The player's whole side at once (Hold the Line, All-In; 0.22.0). */
  | { kind: "all" };

export type Action =
  | { type: "deploy"; card: number; slot: SlotIndex }
  | { type: "attack"; from: SlotIndex; target: Target }
  | { type: "gun"; slot: SlotIndex }
  /** A mech with Legs (a Strider) steps to an adjacent empty slot of its own. */
  | { type: "move"; from: SlotIndex; to: SlotIndex }
  /** Plays an order card from the hand at a target (0.9.0). */
  | { type: "order"; card: number; target: OrderTarget }
  /** The side's Overdrive, once a battle; a lane for Hammerfall (0.30.0). */
  | { type: "overdrive"; lane?: Lane }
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
  /** A side's deck ran out: its `count` used cards are the deck again. */
  | { type: "reshuffle"; side: Side; count: number }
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
  /**
   * Fade (the Quiet, 0.14.0): `side`'s face-up mech at `slot` went
   * face-down again as its turn ended. The opponent saw it face-up, so the
   * event gives nothing away.
   */
  | { type: "fade"; side: Side; slot: SlotIndex; uid: number }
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
  /** `side`'s Walker fell to half hull: its Overdrive is ready (once). */
  | { type: "overdriveReady"; side: Side; faction: FactionId }
  /** `side` used its Overdrive. What it did follows as its own events. */
  | { type: "overdrive"; side: Side; faction: FactionId; lane?: Lane }
  /** Redline, or a Ripsaw's kill: `side`'s mech at `slot` may fire again. */
  | { type: "rearm"; side: Side; slot: SlotIndex }
  /**
   * Lights Out: `side`'s mech at `slot` went unseen. Never sent for one
   * the opponent couldn't see already, so it tells them nothing new.
   */
  | { type: "vanish"; side: Side; slot: SlotIndex; uid: number }
  /** Getaway: `side`'s mech at `slot` went back to its hand (0.38.0). */
  | { type: "recall"; side: Side; slot: SlotIndex; uid: number }
  /** Rerun: an order of `side`'s went from its discard to its hand. */
  | { type: "recover"; side: Side; card: Card }
  /** `side`'s Tripwire in `lane` caught the mech firing from `slot`. */
  | { type: "tripwire"; side: Side; lane: Lane; slot: SlotIndex }
  /** `side`'s rigged mech at `slot` took what destroyed it along. */
  | { type: "rigBlast"; side: Side; slot: SlotIndex }
  /** Turncoat: `side`'s mech at `from` fires on its own side. */
  | {
      type: "turncoat";
      side: Side;
      from: SlotIndex;
      to: SlotIndex | "walker";
      damage: number;
    }
  | { type: "win"; side: Side };

export interface ApplyResult {
  state: BattleState;
  events: BattleEvent[];
}
