/**
 * The preset decks (0.12.0): they fill the deck slots for a new player,
 * so a battle is one tap away. Each is legal and has its own way to win;
 * players can edit them. Tuned with the doctrine matrix sim
 * (lib/hardpoint/deck/__tests__/matrix.test.ts).
 */

import type { CardId } from "../battle/types";

export interface DeckPreset {
  name: string;
  cards: readonly CardId[];
}

/** `count` copies of a card. */
export function copies(count: number, id: CardId): CardId[] {
  return Array.from({ length: count }, () => id);
}

/**
 * Vanguard (0.13.0), the starter: Assault mechs with a little Shadow, the
 * two doctrines a new player has (Siege unlocks on the ranked ladder).
 */
export const VANGUARD: DeckPreset = {
  name: "Vanguard",
  cards: [
    ...copies(2, "scout"),
    ...copies(2, "strider"),
    ...copies(2, "lancer"),
    ...copies(2, "overcharge"),
    ...copies(2, "brawler"),
    ...copies(1, "fieldRepair"),
    ...copies(2, "stalker"),
    ...copies(1, "emp"),
    ...copies(1, "scan"),
  ],
};

/**
 * Blitz: cheap Assault mechs and Neutral muscle, with a little Siege
 * (Spotters, one Artillery, one Barrage). Assault and Neutral alone stop
 * at 12 cards (six cards, two copies each), so every deck needs a second
 * doctrine.
 */
export const BLITZ: DeckPreset = {
  name: "Blitz",
  cards: [
    ...copies(2, "scout"),
    ...copies(2, "strider"),
    ...copies(2, "lancer"),
    ...copies(2, "overcharge"),
    ...copies(2, "brawler"),
    ...copies(1, "fieldRepair"),
    ...copies(2, "spotter"),
    ...copies(1, "artillery"),
    ...copies(1, "barrage"),
  ],
};

/** Ghost Ops: unseen Stalkers and jams, fast Assault mechs to finish. */
export const GHOST_OPS: DeckPreset = {
  name: "Ghost Ops",
  cards: [
    ...copies(2, "stalker"),
    ...copies(1, "scan"),
    ...copies(2, "emp"),
    ...copies(2, "scout"),
    ...copies(2, "lancer"),
    ...copies(2, "strider"),
    ...copies(2, "overcharge"),
    ...copies(2, "brawler"),
  ],
};

/**
 * Long Guns: one Artillery and a Drone Bay behind Spotters, Shadow
 * fakes and jams to buy them time.
 */
export const LONG_GUNS: DeckPreset = {
  name: "Long Guns",
  cards: [
    ...copies(1, "artillery"),
    ...copies(1, "dronebay"),
    ...copies(2, "spotter"),
    ...copies(1, "barrage"),
    ...copies(1, "stalker"),
    ...copies(2, "scan"),
    ...copies(2, "emp"),
    ...copies(2, "decoy"),
    ...copies(2, "brawler"),
    ...copies(1, "fieldRepair"),
  ],
};

/** Every preset (the matrix sim plays them all). */
export const PRESET_DECKS: readonly DeckPreset[] = [
  VANGUARD,
  BLITZ,
  GHOST_OPS,
  LONG_GUNS,
];

/**
 * A new player's three deck slots, in order: two they can play from the
 * start, and Blitz, which waits for Siege.
 */
export const STARTER_DECKS: readonly DeckPreset[] = [
  VANGUARD,
  GHOST_OPS,
  BLITZ,
];
