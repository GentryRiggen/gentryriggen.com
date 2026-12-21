/**
 * Card tiers and Clearance (0.19.0). Tier 1 is filler; tier 2 and tier 3
 * cards are heavy, and a Clearance (C1 to C10) says how many of each a deck
 * holds. Players' decks have had no such limit since 0.61.0, and no screen
 * mentions any of this: it only shapes what the computer brings (a ranked
 * opponent's deck is trimmed to its rank's par, ../ranked/par.ts) and what a
 * shared duel deck says about itself (../duel/deck.ts). Pure.
 *
 * Tiers are set per card, not worked out from cost: Barrage (an order, 4)
 * is tier 1 and Artillery (5) is tier 2, or no Brass deck would fit C1 to
 * C3. Tier 3 is one of each faction's two special cards (0.22.0); the other
 * is tier 2 (Hold the Line, a 1-power order, is tier 1).
 */

import {
  DECK_RULES,
  FIELD_KIT,
  factionOf,
  isArsenal,
  isCombo,
  poolOf,
} from "../battle/cards";
import type { CardId, FactionId } from "../battle/types";

export type Tier = 1 | 2 | 3;

/** Every card's tier. */
export const CARD_TIERS: Readonly<Record<CardId, Tier>> = {
  scout: 1,
  decoy: 1,
  spotter: 1,
  stalker: 1,
  strider: 1,
  militia: 1,
  bulwark: 1,
  mortar: 1,
  picket: 1,
  scan: 1,
  emp: 1,
  fieldRepair: 1,
  overcharge: 1,
  flare: 1,
  // Off the cost bands: see the note at the top.
  barrage: 1,
  brawler: 2,
  lancer: 2,
  shade: 2,
  dronebay: 2,
  artillery: 2,
  // The Arsenal (0.22.0).
  holdTheLine: 1,
  wrecker: 2,
  wraith: 2,
  hunterKiller: 2,
  cathedral: 3,
  allIn: 3,
  blackout: 3,
  orbitalLance: 3,
  // The combo cards (0.38.0).
  getaway: 1,
  scavenger: 1,
  chainGun: 2,
  ripsaw: 2,
  rangingShot: 1,
  loader: 1,
  breacher: 2,
  grudge: 2,
  rigged: 1,
  sleeper: 1,
  knife: 1,
  turncoat: 1,
  tripwire: 1,
  rerun: 1,
  fireControl: 2,
  railGun: 2,
  // The field kit (0.91.0): mechs costing 3 or more are heavy.
  bastion: 2,
  entrench: 1,
  counterfire: 1,
  berserker: 2,
  hotrod: 2,
  nitro: 1,
  ambusher: 2,
  cutthroat: 2,
  smoke: 1,
  marksman: 2,
  relay: 1,
  reload: 1,
  medic: 1,
  // Off the cost bands, like Barrage: it draws, it isn't heavy.
  resupply: 1,
};

export function tierOf(id: CardId): Tier {
  return CARD_TIERS[id];
}

/** How many heavy cards a Clearance allows (or a deck holds). */
export interface TierCounts {
  tier2: number;
  tier3: number;
}

export const MIN_CLEARANCE = 1;
export const MAX_CLEARANCE = 10;

/**
 * The caps, C1 first: the design's table, with room for the five cards a
 * deck grew by in 0.47.0 (Brass has just 16 tier 1 cards to its name, so
 * fewer heavy ones would leave its C1 decks no choices).
 */
export const CLEARANCE_CAPS: readonly TierCounts[] = [
  { tier2: 6, tier3: 0 },
  { tier2: 7, tier3: 0 },
  { tier2: 8, tier3: 0 },
  { tier2: 8, tier3: 1 },
  { tier2: 9, tier3: 1 },
  { tier2: 10, tier3: 1 },
  { tier2: 10, tier3: 2 },
  { tier2: 11, tier3: 2 },
  { tier2: 12, tier3: 2 },
  { tier2: 12, tier3: 3 },
];

export function clampClearance(clearance: number): number {
  return Math.min(
    MAX_CLEARANCE,
    Math.max(MIN_CLEARANCE, Math.round(clearance))
  );
}

/** What Clearance `clearance` allows. */
export function capsAt(clearance: number): TierCounts {
  return CLEARANCE_CAPS[clampClearance(clearance) - 1];
}

/** The heavy cards a deck holds. */
export function tierCounts(cards: readonly CardId[]): TierCounts {
  let tier2 = 0;
  let tier3 = 0;
  for (const id of cards) {
    const tier = CARD_TIERS[id];
    if (tier === 2) tier2 += 1;
    else if (tier === 3) tier3 += 1;
  }
  return { tier2, tier3 };
}

/** Does the deck hold no more heavy cards than `clearance` allows? */
export function fitsClearance(
  cards: readonly CardId[],
  clearance: number
): boolean {
  const caps = capsAt(clearance);
  const has = tierCounts(cards);
  return has.tier2 <= caps.tier2 && has.tier3 <= caps.tier3;
}

/** The lowest Clearance a deck fits, or null past C10. */
export function clearanceNeeded(cards: readonly CardId[]): number | null {
  for (let c = MIN_CLEARANCE; c <= MAX_CLEARANCE; c += 1) {
    if (fitsClearance(cards, c)) return c;
  }
  return null;
}

/**
 * `cards` cut down to Clearance `clearance` (a ranked opponent carries par):
 * each heavy card over its cap, tier 3 first and Neutral ones before the
 * faction's own, is swapped for a tier 1 card of the faction's pool that
 * still has a copy to spare, the faction's own first. A deck that fits
 * comes back as it was; one with no spare filler keeps what it can't swap.
 */
export function fitDeck(
  cards: readonly CardId[],
  faction: FactionId,
  clearance: number
): CardId[] {
  const caps = capsAt(clearance);
  const out = [...cards];
  const fillers = poolOf(faction)
    .filter(
      (id) => CARD_TIERS[id] === 1 && !isArsenal(id) && !FIELD_KIT.includes(id)
    )
    .sort(
      (a, b) =>
        // The plain cards run out first: then the combo ones.
        Number(isCombo(a)) - Number(isCombo(b)) ||
        Number(factionOf(a) === "neutral") - Number(factionOf(b) === "neutral")
    );
  for (const tier of [3, 2] as const) {
    const cap = tier === 3 ? caps.tier3 : caps.tier2;
    for (;;) {
      const has = tierCounts(out)[tier === 3 ? "tier3" : "tier2"];
      if (has <= cap) break;
      const at = victimIndex(out, tier);
      const filler = fillers.find(
        (id) => out.filter((c) => c === id).length < DECK_RULES.maxCopies
      );
      if (at < 0 || !filler) break;
      out[at] = filler;
    }
  }
  return out;
}

/** The heavy card of `tier` to give up: the last Neutral one, else the last. */
function victimIndex(cards: readonly CardId[], tier: Tier): number {
  let last = -1;
  for (let i = cards.length - 1; i >= 0; i -= 1) {
    if (CARD_TIERS[cards[i]] !== tier) continue;
    if (factionOf(cards[i]) === "neutral") return i;
    if (last < 0) last = i;
  }
  return last;
}
