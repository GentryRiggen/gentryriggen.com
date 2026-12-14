import { UNITS, emptyBoard } from "../cards";
import { newBattle } from "../engine";
import type {
  BattleState,
  Card,
  CardId,
  FactionId,
  Mech,
  Side,
  SlotIndex,
  UnitId,
} from "../types";

let uid = 1000;

export function mech(unit: UnitId, overrides: Partial<Mech> = {}): Mech {
  uid += 1;
  return {
    uid,
    unit,
    atk: UNITS[unit].atk,
    maxHull: UNITS[unit].hull,
    hull: UNITS[unit].hull,
    revealed: false,
    deployedThisTurn: false,
    hasAttacked: false,
    hasMoved: false,
    jammed: false,
    boost: 0,
    hitThisTurn: false,
    ...overrides,
  };
}

/** A plain card for a hand (a mech or an order). */
export function card(uid: number, unit: CardId): Card {
  return { uid, unit };
}

type Layout = Partial<Record<SlotIndex, Mech>>;

/**
 * A battle on the player's turn with power to spare and the given boards
 * (slots not listed are empty). No factions, so no traits, unless given.
 */
export function battle(
  player: Layout = {},
  enemy: Layout = {},
  active: Side = "player",
  factions: Partial<Record<Side, FactionId | null>> = {}
): BattleState {
  const state = newBattle(42, {
    factions: { player: null, enemy: null, ...factions },
  });
  state.active = active;
  for (const [side, layout] of [
    ["player", player],
    ["enemy", enemy],
  ] as const) {
    const board = emptyBoard();
    for (const [slot, m] of Object.entries(layout)) board[Number(slot)] = m;
    state.sides[side].board = board;
    state.sides[side].power = 6;
    state.sides[side].maxPower = 6;
  }
  return state;
}
