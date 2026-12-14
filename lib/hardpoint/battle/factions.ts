/**
 * The four factions (0.14.0). Each is a card pool (`faction` on every
 * card in ./cards.ts, Neutral cards shared) and one trait only its side
 * plays with. Each trait is one rule, checked in one place in the engine,
 * and the AI reads it from the public faction.
 *
 * The counters go round: Brass beats the Rattlers, the Rattlers beat the
 * Quiet, the Quiet beat Overwatch and Overwatch beats Brass.
 */

import { RULES, isFront } from "./cards";
import type { FactionId, SlotIndex } from "./types";

export type TraitId = "dugIn" | "hotStart" | "fade" | "watchtower";

export interface FactionDef {
  id: FactionId;
  /** "Brass Legion". */
  name: string;
  /** "Brass", where the full name won't fit. */
  short: string;
  /** A few words on how it fights. */
  identity: string;
  trait: TraitId;
  /** "Dug In". */
  traitName: string;
  /** The trait in one line of plain words. */
  traitRule: string;
}

/** The tunable numbers of the traits. */
export const TRAIT_RULES = {
  /** Dug In: damage off each hit on a front-row mech (never below 1). */
  dugIn: 1,
  /** Hot Start: the dearest mech that may attack the turn it lands. */
  hotStartCost: 2,
  /** Watchtower: the Walker gun's damage (`RULES.gunDamage` without). */
  watchtowerGun: 2,
} as const;

export const FACTIONS: Readonly<Record<FactionId, FactionDef>> = {
  brass: {
    id: "brass",
    name: "Brass Legion",
    short: "Brass",
    identity: "Walls and big guns",
    trait: "dugIn",
    traitName: "Dug In",
    traitRule: `Your front-row mechs take ${TRAIT_RULES.dugIn} less from each hit (never below 1).`,
  },
  rattlers: {
    id: "rattlers",
    name: "Red Rattlers",
    short: "Rattlers",
    identity: "Fast, cheap and loud",
    trait: "hotStart",
    traitName: "Hot Start",
    traitRule: `The first mech costing ${TRAIT_RULES.hotStartCost} or less you deploy each turn may attack at once.`,
  },
  quiet: {
    id: "quiet",
    name: "The Quiet",
    short: "Quiet",
    identity: "Unseen, fakes and jams",
    trait: "fade",
    traitName: "Fade",
    traitRule:
      "As your turn ends, each of your mechs not hit that turn goes face-down again.",
  },
  overwatch: {
    id: "overwatch",
    name: "Overwatch",
    short: "Overwatch",
    identity: "Sees all, strikes from afar",
    trait: "watchtower",
    traitName: "Watchtower",
    traitRule: `Your Walker's gun hits for ${TRAIT_RULES.watchtowerGun}.`,
  },
};

/** The factions, in the order the screens show them. */
export const FACTION_IDS: readonly FactionId[] = [
  "brass",
  "rattlers",
  "quiet",
  "overwatch",
];

export function isFactionId(v: unknown): v is FactionId {
  return (
    typeof v === "string" && (FACTION_IDS as readonly string[]).includes(v)
  );
}

/** Does a side of `faction` play with `trait`? (Null: no trait at all.) */
export function hasTrait(faction: FactionId | null, trait: TraitId): boolean {
  return faction !== null && FACTIONS[faction].trait === trait;
}

/** Dug In: what a hit of `damage` does to a mech at `slot`. */
export function hitDamage(
  faction: FactionId | null,
  slot: SlotIndex,
  damage: number
): number {
  if (!hasTrait(faction, "dugIn") || !isFront(slot)) return damage;
  return Math.max(Math.min(1, damage), damage - TRAIT_RULES.dugIn);
}

/** Watchtower: what a side's Walker gun hits for. */
export function gunDamage(faction: FactionId | null): number {
  return hasTrait(faction, "watchtower")
    ? TRAIT_RULES.watchtowerGun
    : RULES.gunDamage;
}

/** Hot Start: may a mech costing `cost` attack the turn it lands? */
export function isHotStart(
  faction: FactionId | null,
  alreadyUsed: boolean,
  cost: number
): boolean {
  return (
    hasTrait(faction, "hotStart") &&
    !alreadyUsed &&
    cost <= TRAIT_RULES.hotStartCost
  );
}

/**
 * The faction most of a deck's cards belong to (Neutral left out), if
 * any. A tie goes to the faction listed first in `order`.
 */
export function majorityFaction(
  factions: readonly (FactionId | "neutral")[],
  order: readonly FactionId[] = FACTION_IDS
): FactionId | null {
  let best: FactionId | null = null;
  let most = 0;
  for (const id of order) {
    const n = factions.filter((f) => f === id).length;
    if (n > most) {
      best = id;
      most = n;
    }
  }
  return best;
}
