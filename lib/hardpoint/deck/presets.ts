/**
 * The three preset decks (0.12.0): they fill the deck slots for a new
 * player (and one coming from runs), so a battle is one tap away. Each is
 * legal and has its own way to win; players can edit them. Tuned with the
 * doctrine matrix sim (lib/hardpoint/deck/__tests__/matrix.test.ts).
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
 * Blitz: cheap Assault mechs and Neutral muscle, a few Siege cards to
 * see what is coming. (Assault and Neutral alone stop at 12 cards: six
 * cards, two copies each.)
 */
export const BLITZ: DeckPreset = {
  name: "Blitz",
  cards: [
    ...copies(2, "scout"),
    ...copies(2, "strider"),
    ...copies(2, "lancer"),
    ...copies(2, "overcharge"),
    ...copies(2, "brawler"),
    ...copies(2, "fieldRepair"),
    ...copies(2, "spotter"),
    ...copies(1, "barrage"),
  ],
};

/** Ghost Ops: unseen Stalkers, fakes and jams, Assault to finish. */
export const GHOST_OPS: DeckPreset = {
  name: "Ghost Ops",
  cards: [
    ...copies(2, "stalker"),
    ...copies(2, "decoy"),
    ...copies(2, "scan"),
    ...copies(2, "emp"),
    ...copies(2, "scout"),
    ...copies(2, "lancer"),
    ...copies(1, "strider"),
    ...copies(2, "brawler"),
  ],
};

/** Long Guns: Artillery and drones from the back, Shadow to see by. */
export const LONG_GUNS: DeckPreset = {
  name: "Long Guns",
  cards: [
    ...copies(2, "artillery"),
    ...copies(2, "dronebay"),
    ...copies(2, "spotter"),
    ...copies(1, "barrage"),
    ...copies(2, "stalker"),
    ...copies(1, "scan"),
    ...copies(1, "decoy"),
    ...copies(2, "brawler"),
    ...copies(2, "fieldRepair"),
  ],
};

/** The presets, in slot order. */
export const PRESET_DECKS: readonly DeckPreset[] = [
  BLITZ,
  GHOST_OPS,
  LONG_GUNS,
];
