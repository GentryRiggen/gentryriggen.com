/**
 * What you could be sure of as your turn began (0.99.0): the board with
 * everything you couldn't see marked as such, and which moves of the turn
 * come out the same whatever it was. A line of such moves that wins, wins
 * in every battle that looks like this one, so "You had it" can say so and
 * be right. Pure.
 *
 * Why it holds. Three things are hidden on your turn: what a face-down
 * mech is (and its hull, or what a Sleeper has saved up), whether an
 * unseen mech stands in a slot that looks empty, and their traps. With any
 * trap set nothing is claimed at all. For the other two, `isCertain`
 * refuses every move that touches, reveals or passes one, and every card
 * drawn. What is left reads only the shown board, your own side and how
 * many of theirs are face-up, so each such move does the same in all of
 * them. (Their hand and both decks never matter until a card is drawn.)
 */

import {
  DECK_RULES,
  LANES,
  SLOTS,
  UNITS,
  UNIT_IDS,
  backOf,
  frontOf,
  isFront,
  isInPool,
  laneOf,
  unitsCosting,
} from "../battle/cards";
import { lastOrder } from "../battle/engine";
import type {
  Action,
  BattleState,
  Mech,
  OrderId,
  SlotIndex,
  UnitId,
} from "../battle/types";
import { isHidden, isUnseen, publicView, type SideView } from "../battle/view";

export interface Known {
  /**
   * The battle as you saw it, to play the turn out on: a face-down mech is
   * any mech of its cost (`isCertain` keeps every move off it), nobody
   * unseen, no decks and no hand of theirs.
   */
  battle: BattleState;
  /** Slots of theirs that looked empty and may not have been. */
  isUnsure: readonly boolean[];
}

/** Can a mech of this side's stand unseen at all (a Stalker, Lights Out)? */
const hasUnseen = (id: UnitId) => UNITS[id].stealth;

/**
 * How many of their mechs could be standing unseen: the cards of their
 * deck that are in no pile you can count. (A burnt card is missing too,
 * which only makes this careful.)
 */
function unaccounted(side: SideView, deckSize: number): number {
  const standing = side.board.filter((m) => m !== null).length;
  const counted =
    side.deckCount + side.handCount + side.discard.length + standing;
  return Math.max(0, deckSize - counted);
}

/** What a face-down mech is played as: any would do. */
function standIn(uid: number, unit: UnitId): Mech {
  const def = UNITS[unit];
  return {
    uid,
    unit,
    atk: def.atk,
    maxHull: def.hull,
    hull: def.hull,
    revealed: false,
    deployedThisTurn: false,
    hasAttacked: false,
    hasMoved: false,
    jammed: false,
    boost: 0,
    hitThisTurn: false,
  };
}

/**
 * What you knew at `battle`, your turn just begun, from the public view
 * alone. Null when nothing may be claimed: it isn't your turn, a trap of
 * theirs is set, or a battle from before factions. `deckSize` is their
 * deck's, if it was ever more than the rules say.
 */
export function knownAt(
  battle: BattleState,
  deckSize: number = DECK_RULES.size
): Known | null {
  const view = publicView(battle, "player");
  const foe = view.sides.enemy;
  if (view.active !== "player" || view.winner) return null;
  if (!foe.faction || !battle.sides.player.faction) return null;
  if (foe.traps > 0) return null;
  const canHide = UNIT_IDS.some(
    (id) => hasUnseen(id) && isInPool(id, foe.faction)
  );
  const isUnseenPossible =
    canHide && unaccounted(foe, Math.max(deckSize, DECK_RULES.size)) > 0;
  const board = foe.board.map((seen): Mech | null => {
    if (!seen) return null;
    if (!isHidden(seen)) return { ...seen };
    const [unit] = unitsCosting(seen.cost, foe.faction);
    return {
      ...standIn(seen.uid, unit),
      ...(seen.marked ? { marked: seen.marked } : {}),
    };
  });
  const { player, enemy } = battle.sides;
  return {
    battle: {
      seed: 0,
      round: view.round,
      active: "player",
      winner: null,
      sides: {
        player: { ...player, deck: [] },
        enemy: {
          faction: foe.faction,
          hotStartUsed: foe.hotStartUsed,
          walker: foe.walker,
          walkerMax: foe.walkerMax,
          power: foe.power,
          maxPower: foe.maxPower,
          turnsTaken: foe.turnsTaken,
          deck: [],
          hand: [],
          board,
          gunUsed: foe.gunUsed,
          lost: foe.lost,
          discard: [],
          // Public, all of it (`overdriveStatus`).
          ...(enemy.overdriveOff ? { overdriveOff: true } : {}),
          ...(enemy.overdriveUsed ? { overdriveUsed: true } : {}),
          ...(enemy.overdriveSeen ? { overdriveSeen: true } : {}),
        },
      },
    },
    isUnsure: foe.board.map((seen) => isUnseenPossible && seen === null),
  };
}

/** Something you can't see is, or may be, at this slot of theirs. */
export function isMurky(
  { isUnsure }: Known,
  state: BattleState,
  slot: SlotIndex
): boolean {
  const mech = state.sides.enemy.board[slot];
  return mech ? !mech.revealed : isUnsure[slot];
}

/** Both slots of this lane of theirs are plain to see, or plainly empty. */
export function isLaneClear(
  known: Known,
  state: BattleState,
  slot: SlotIndex
): boolean {
  const lane = laneOf(slot);
  return (
    !isMurky(known, state, frontOf(lane)) &&
    !isMurky(known, state, backOf(lane))
  );
}

/**
 * How hard the mech at `slot` hits is known: not with a card behind it
 * that could be a Loader.
 */
function isAttackKnown(
  known: Known,
  state: BattleState,
  slot: SlotIndex
): boolean {
  if (!isFront(slot)) return true;
  const back = backOf(laneOf(slot));
  if (!isMurky(known, state, back)) return true;
  const { faction, board } = state.sides.enemy;
  const mech = board[back];
  const could = mech
    ? unitsCosting(UNITS[mech.unit].cost, faction)
    : UNIT_IDS.filter((id) => isInPool(id, faction));
  return !could.some((id) => UNITS[id].loads);
}

/** Orders that draw: what comes is luck. */
const DRAWS: ReadonlySet<string> = new Set<OrderId>(["scan", "resupply"]);

/**
 * Does `action`, played at `state` (reached from `known` by such moves),
 * do the same whatever you couldn't see?
 */
export function isCertain(
  known: Known,
  state: BattleState,
  action: Action
): boolean {
  const { player: me, enemy: foe } = state.sides;
  const isClear = (slot: SlotIndex) => !isMurky(known, state, slot);
  switch (action.type) {
    case "end":
      return false;
    case "move":
      return true;
    case "gun":
      return isClear(action.slot);
    case "deploy": {
      const card = me.hand.find((c) => c.uid === action.card);
      const kind = card && UNITS[card.unit as UnitId].scan;
      if (!kind) return true;
      // It shows what stands in its lane: a Scout only what is unseen.
      const lane = laneOf(action.slot);
      return kind === "lane"
        ? isLaneClear(known, state, action.slot)
        : [frontOf(lane), backOf(lane)].every(
            (slot) => foe.board[slot] !== null || isClear(slot)
          );
    }
    case "attack": {
      const { target } = action;
      const attacker = me.board[action.from];
      if (!attacker) return false;
      const def = UNITS[attacker.unit];
      if (target.kind === "walker") {
        // A Wraith nobody has seen goes past anything.
        if (def.slipsPast && isUnseen(attacker)) return true;
        return isLaneClear(known, state, action.from);
      }
      const { slot } = target;
      if (!isClear(slot) || !isAttackKnown(known, state, slot)) return false;
      return (
        isFront(slot) ||
        def.pattern?.ignoresGuard === true ||
        isClear(frontOf(laneOf(slot)))
      );
    }
    case "overdrive":
      if (action.lane !== undefined) {
        return isLaneClear(known, state, frontOf(action.lane));
      }
      // All Eyes shows everything there is.
      return me.faction !== "overwatch" || SLOTS.every(isClear);
    case "order": {
      const card = me.hand.find((c) => c.uid === action.card);
      if (!card || DRAWS.has(card.unit)) return false;
      const { target } = action;
      switch (card.unit as OrderId) {
        case "flare":
          return false;
        case "barrage":
        case "blackout":
          return (
            target.kind === "lane" &&
            isLaneClear(known, state, frontOf(target.lane))
          );
        case "emp":
        case "rangingShot":
        case "orbitalLance":
          return target.kind === "mech" && isClear(target.slot);
        case "counterfire":
          return (
            target.kind === "mech" &&
            isClear(target.slot) &&
            isAttackKnown(known, state, target.slot)
          );
        case "turncoat":
          // It fires at whoever stands with it, or on their Walker.
          return (
            target.kind === "mech" &&
            isLaneClear(known, state, target.slot) &&
            isAttackKnown(known, state, target.slot)
          );
        case "rerun": {
          const last = lastOrder(me.discard);
          return last !== null && !DRAWS.has(last.unit);
        }
        default:
          // Your own side only.
          return true;
      }
    }
  }
}

/** The lanes of theirs with nothing hidden in them, as the turn began. */
export function clearLanes(known: Known): boolean[] {
  return LANES.map((lane) => isLaneClear(known, known.battle, frontOf(lane)));
}
