/**
 * The combo cards' moving numbers (0.38.0): what a shot hits for and what a
 * card costs right now, after everything that has happened this turn. The
 * engine, the AI, the previews and the card faces all read them here, so
 * the number on a card is always the number it plays with.
 *
 * Each takes the whole battle or one side's view of it: from a view, what
 * that side can't see (a face-down Loader behind their Brawler) isn't
 * counted, so a number never gives a secret away.
 */

import {
  COMBO_RULES,
  KIT_RULES,
  UNITS,
  backOf,
  costOf,
  isFront,
  isUnit,
  laneOf,
} from "./cards";
import { gunDamage, hitDamage } from "./factions";
import { isOverdriveHull } from "./overdrive";
import type { CardId, FactionId, Mech, Side, SlotIndex } from "./types";
import type { SeenMech } from "./view";

/** What a side has done so far this turn (a SideState or a SideView). */
export interface TurnSoFar {
  /** Its faction (Watchtower). */
  faction?: FactionId | null;
  /** Shots it has fired this turn, its Walker's gun included. */
  shots?: number;
  /** Enemy mechs it has destroyed this turn. */
  kills?: number;
  /** Its Walker's hull, public (the Berserker reads it). */
  walker?: number;
  walkerMax?: number;
}

/** A BattleState or a BattleView. */
export interface Boards {
  sides: Readonly<
    Record<Side, TurnSoFar & { board: readonly (SeenMech | null)[] }>
  >;
}

const faceUp = (seen: SeenMech | null): Mech | null =>
  seen && !("hidden" in seen) ? seen : null;

/** Is a working Loader feeding the mech at `slot`? */
function isLoaded(
  board: readonly (SeenMech | null)[],
  slot: SlotIndex
): boolean {
  if (!isFront(slot)) return false;
  const behind = faceUp(board[backOf(laneOf(slot))]);
  return !!behind && UNITS[behind.unit].loads && !behind.jammed;
}

/** How much above its own attack `side`'s mech hits right now. */
export function attackBonus(battle: Boards, side: Side, mech: Mech): number {
  const def = UNITS[mech.unit];
  const me = battle.sides[side];
  let bonus = mech.charge ?? 0;
  if (def.revsUp) bonus += me.shots ?? 0;
  // The Berserker, with its Walker at half hull or less.
  if (
    def.redlineAtk > 0 &&
    me.walker !== undefined &&
    me.walkerMax !== undefined &&
    isOverdriveHull(me.walker, me.walkerMax)
  ) {
    bonus += def.redlineAtk;
  }
  if (def.tracks) {
    const foe = battle.sides[side === "player" ? "enemy" : "player"];
    bonus += foe.board.filter((m) => faceUp(m)?.revealed).length;
  }
  const slot = me.board.findIndex((m) => m?.uid === mech.uid);
  if (mech.atk > 0 && slot >= 0 && isLoaded(me.board, slot as SlotIndex)) {
    bonus += COMBO_RULES.loaderAtk;
  }
  return bonus;
}

/** A mech's attack as it stands now, what it hits back with too. */
export function attackNow(battle: Boards, side: Side, mech: Mech): number {
  return mech.atk + attackBonus(battle, side, mech);
}

/**
 * What `mech`'s next shot hits for: an Overcharge adds to that one only,
 * and some hit what is hurt, jammed or lit up harder. `target` is null for
 * a Walker; nothing is known of a face-down one.
 */
export function shotDamage(
  battle: Boards,
  side: Side,
  mech: Mech,
  target: SeenMech | null = null
): number {
  const def = UNITS[mech.unit];
  let damage = attackNow(battle, side, mech) + mech.boost;
  // The Ambusher, from a face-down card (the shot then shows it).
  if (!mech.revealed) damage += def.ambushAtk;
  const at = faceUp(target);
  if (at) {
    if (at.jammed) damage += def.jammedBonus;
    if (at.hull < at.maxHull) damage += def.damagedBonus;
    if (at.lit) damage += COMBO_RULES.litAtk;
    // The Marksman, on a mech its side can see.
    if (at.revealed) damage += def.seenAtk;
  }
  return damage;
}

/** What `side`'s mech hits back with: its attack, and a Bastion's more. */
export function answerNow(battle: Boards, side: Side, mech: Mech): number {
  return attackNow(battle, side, mech) + UNITS[mech.unit].retort;
}

/**
 * What `side`'s Walker gun hits for: Watchtower, and a Relay standing (one
 * lands face-up, so this never names a face-down card).
 */
export function gunNow(battle: Boards, side: Side): number {
  const me = battle.sides[side];
  const relay = me.board.some((m) => {
    const mech = faceUp(m);
    return !!mech && UNITS[mech.unit].boostsGun;
  });
  return gunDamage(me.faction ?? null) + (relay ? KIT_RULES.relayGun : 0);
}

/**
 * What a hit of `damage` takes off the mech at `slot`: a Ranging Shot's
 * mark adds to it, Dug In takes its edge off, Hold the Line all of it.
 */
export function landedDamage(
  faction: FactionId | null,
  slot: SlotIndex,
  seen: SeenMech,
  damage: number
): number {
  if (faceUp(seen)?.shielded) return 0;
  const marked = seen.marked ? COMBO_RULES.markDamage : 0;
  return hitDamage(faction, slot, damage + marked);
}

/**
 * How much Dug In takes off a hit of `damage` on the mech at `slot` (0 when
 * the hit isn't cut, or a Hold the Line stops all of it), so a preview can
 * say why a number is smaller than the rule's.
 */
export function dugInCut(
  faction: FactionId | null,
  slot: SlotIndex,
  seen: SeenMech,
  damage: number
): number {
  if (faceUp(seen)?.shielded) return 0;
  const full = damage + (seen.marked ? COMBO_RULES.markDamage : 0);
  return full - hitDamage(faction, slot, full);
}

/** Is this card free right now (a Scavenger, once a mech has fallen)? */
export function isFreeNow(side: TurnSoFar, id: CardId): boolean {
  return isUnit(id) && UNITS[id].salvages && (side.kills ?? 0) > 0;
}

/** What playing this card costs right now. */
export function playCost(side: TurnSoFar, id: CardId): number {
  return isFreeNow(side, id) ? 0 : costOf(id);
}
