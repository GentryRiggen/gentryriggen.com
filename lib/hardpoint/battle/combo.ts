/**
 * The combo cards' moving numbers (0.38.0): what a shot hits for and what a
 * card costs right now, after everything its side has done this turn. The
 * engine, the AI, the previews and the card faces all read them here, so
 * the number on a card is always the number it plays with.
 *
 * Everything here is public: shots and wrecks happen in the open.
 */

import { UNITS, costOf, isUnit } from "./cards";
import type { CardId, Mech } from "./types";

/** What a side has done so far this turn (a SideState or a SideView). */
export interface TurnSoFar {
  /** Shots it has fired this turn, its Walker's gun included. */
  shots?: number;
  /** Enemy mechs it has destroyed this turn. */
  kills?: number;
}

/** A mech's attack as it stands now: a Chain Gun's climbs with each shot. */
export function attackNow(side: TurnSoFar, mech: Mech): number {
  return mech.atk + (UNITS[mech.unit].revsUp ? (side.shots ?? 0) : 0);
}

/** What its next shot hits for: an Overcharge adds to that one only. */
export function shotDamage(side: TurnSoFar, mech: Mech): number {
  return attackNow(side, mech) + mech.boost;
}

/** Is this card free right now (a Scavenger, once a mech has fallen)? */
export function isFreeNow(side: TurnSoFar, id: CardId): boolean {
  return isUnit(id) && UNITS[id].salvages && (side.kills ?? 0) > 0;
}

/** What playing this card costs right now. */
export function playCost(side: TurnSoFar, id: CardId): number {
  return isFreeNow(side, id) ? 0 : costOf(id);
}
