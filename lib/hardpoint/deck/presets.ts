/**
 * The preset decks (0.14.0): one starter per faction, each legal, each
 * playing to its faction's trait. They fill a new player's deck slots, so
 * a battle is one tap away, and the faction matrix sim
 * (lib/hardpoint/deck/__tests__/matrix.test.ts) plays them against each
 * other.
 *
 * A faction's pool is four cards of its own and four Neutral ones, so a
 * 15-card deck holds two of each but one. Each starter picks that one.
 */

import type { CardId, FactionId } from "../battle/types";

export interface DeckPreset {
  name: string;
  faction: FactionId;
  cards: readonly CardId[];
}

/** `count` copies of a card. */
export function copies(count: number, id: CardId): CardId[] {
  return Array.from({ length: count }, () => id);
}

/** Brass Legion: Bulwarks up front, Mortars and one Artillery behind. */
export const IRON_LINE: DeckPreset = {
  name: "Iron Line",
  faction: "brass",
  cards: [
    ...copies(2, "bulwark"),
    ...copies(2, "mortar"),
    ...copies(2, "barrage"),
    ...copies(1, "artillery"),
    ...copies(2, "militia"),
    ...copies(2, "brawler"),
    ...copies(2, "fieldRepair"),
    ...copies(2, "flare"),
  ],
};

/** Red Rattlers: cheap mechs that hit the turn they land. */
export const RATTLE_RUSH: DeckPreset = {
  name: "Rattle Rush",
  faction: "rattlers",
  cards: [
    ...copies(2, "scout"),
    ...copies(2, "strider"),
    ...copies(2, "lancer"),
    ...copies(2, "overcharge"),
    ...copies(2, "militia"),
    ...copies(2, "brawler"),
    ...copies(2, "fieldRepair"),
    ...copies(1, "flare"),
  ],
};

/** The Quiet: Stalkers and Shades nobody sees, fakes and jams. */
export const STILL_WATER: DeckPreset = {
  name: "Still Water",
  faction: "quiet",
  cards: [
    ...copies(2, "stalker"),
    ...copies(2, "shade"),
    ...copies(2, "decoy"),
    ...copies(2, "emp"),
    ...copies(2, "militia"),
    ...copies(2, "brawler"),
    ...copies(2, "fieldRepair"),
    ...copies(1, "flare"),
  ],
};

/**
 * Overwatch: Spotters, Scans and Flares find them, drones and the gun
 * finish. Two Flares and one Militia: with one Flare the Rattlers won
 * only about a third of their games against it.
 */
export const LONG_WATCH: DeckPreset = {
  name: "Long Watch",
  faction: "overwatch",
  cards: [
    ...copies(2, "picket"),
    ...copies(2, "spotter"),
    ...copies(2, "dronebay"),
    ...copies(2, "scan"),
    ...copies(1, "militia"),
    ...copies(2, "brawler"),
    ...copies(2, "fieldRepair"),
    ...copies(2, "flare"),
  ],
};

/** Every preset, in the factions' order (the matrix sim plays them all). */
export const PRESET_DECKS: readonly DeckPreset[] = [
  IRON_LINE,
  RATTLE_RUSH,
  STILL_WATER,
  LONG_WATCH,
];

/** Each faction's starter. */
export const STARTER_BY_FACTION: Readonly<Record<FactionId, DeckPreset>> = {
  brass: IRON_LINE,
  rattlers: RATTLE_RUSH,
  quiet: STILL_WATER,
  overwatch: LONG_WATCH,
};

/** A new player's three deck slots, in order. */
export const STARTER_DECKS: readonly DeckPreset[] = [
  RATTLE_RUSH,
  IRON_LINE,
  STILL_WATER,
];
