import type { InteriorMap } from "../interior/types";
import { BRITANNIC_INTERIOR } from "../interior/britannic";
import { CARPATHIA_INTERIOR } from "../interior/carpathia";
import { CONCORDIA_INTERIOR } from "../interior/concordia";
import { FITZGERALD_INTERIOR } from "../interior/fitzgerald";
import { LUSITANIA_INTERIOR } from "../interior/lusitania";
import { POSEIDON_INTERIOR } from "../interior/poseidon";
import { withInterior } from "../interior/merge";
import { TITANIC_INTERIOR } from "../interior/titanic";
import type { ShipId } from "../ships/types";
import { BRITANNIC_SPOTS, BRITANNIC_WALK } from "./britannicDecks";
import { CARPATHIA_SPOTS, CARPATHIA_WALK } from "./carpathiaDecks";
import { CONCORDIA_SPOTS, CONCORDIA_WALK } from "./concordiaDecks";
import { FITZGERALD_SPOTS, FITZGERALD_WALK } from "./fitzgeraldDecks";
import { ICON_SPOTS, ICON_WALK } from "./iconDecks";
import { LUSITANIA_SPOTS, LUSITANIA_WALK } from "./lusitaniaDecks";
import { NORMANDIE_SPOTS, NORMANDIE_WALK } from "./normandieDecks";
import { POSEIDON_SPOTS, POSEIDON_WALK } from "./poseidonDecks";
import { TITANIC_SPOTS, TITANIC_WALK } from "./titanicDecks";
import { WONDER_SPOTS, WONDER_WALK } from "./wonderDecks";
import type { DeckSpot, WalkMap } from "./types";

/** What you can walk on and inside, for one ship. */
export interface ShipWalk {
  /** The open decks. */
  deck: WalkMap;
  /** The rooms, merged into the deck map (`withInterior`) on first use. */
  interior?: InteriorMap;
  /**
   * Places on her open decks to pick while walking (1.19, README
   * "Places"). Kept beside the map, not in it, so the map's data is
   * unchanged.
   */
  spots?: readonly DeckSpot[];
}

/** Every walkable ship. A ship not here cannot be walked on. */
export const SHIP_WALKS: Partial<Record<ShipId, ShipWalk>> = {
  titanic: {
    deck: TITANIC_WALK,
    interior: TITANIC_INTERIOR,
    spots: TITANIC_SPOTS,
  },
  // Her sister's deck map, spots and rooms, by reference (spec R19): the
  // same frames and decks, and every room the Titanic's walk has (the Grand
  // Staircase, a B deck suite corridor, Scotland Road, a third-class cabin)
  // the Olympic had in 1911. Water inside follows her own compartments,
  // which have the Titanic's ids.
  olympic: {
    deck: TITANIC_WALK,
    interior: TITANIC_INTERIOR,
    spots: TITANIC_SPOTS,
  },
  lusitania: {
    deck: LUSITANIA_WALK,
    interior: LUSITANIA_INTERIOR,
    spots: LUSITANIA_SPOTS,
  },
  britannic: {
    deck: BRITANNIC_WALK,
    interior: BRITANNIC_INTERIOR,
    spots: BRITANNIC_SPOTS,
  },
  carpathia: {
    deck: CARPATHIA_WALK,
    interior: CARPATHIA_INTERIOR,
    spots: CARPATHIA_SPOTS,
  },
  concordia: {
    deck: CONCORDIA_WALK,
    interior: CONCORDIA_INTERIOR,
    spots: CONCORDIA_SPOTS,
  },
  fitzgerald: {
    deck: FITZGERALD_WALK,
    interior: FITZGERALD_INTERIOR,
    spots: FITZGERALD_SPOTS,
  },
  poseidon: {
    deck: POSEIDON_WALK,
    interior: POSEIDON_INTERIOR,
    spots: POSEIDON_SPOTS,
  },
  // Her open decks only (no rooms yet: her first-class dining room is a
  // follow-up).
  normandie: {
    deck: NORMANDIE_WALK,
    spots: NORMANDIE_SPOTS,
  },
  // Her open top decks and boat deck (no rooms yet).
  icon: {
    deck: ICON_WALK,
    spots: ICON_SPOTS,
  },
  // Her sister's deck map and spots, by reference (one hull, as the
  // Olympic borrows the Titanic's): the spots name nothing only the Icon
  // has.
  legend: {
    deck: ICON_WALK,
    spots: ICON_SPOTS,
  },
  // Central Park, the Boardwalk, the AquaTheater and her boat deck (no
  // rooms yet).
  wonder: {
    deck: WONDER_WALK,
    spots: WONDER_SPOTS,
  },
};

const merged = new Map<ShipId, WalkMap>();

/**
 * A ship's walk map, or null for a ship you cannot walk on: its open decks,
 * with its interior merged in (built once) when it has one.
 */
export function walkMapFor(ship: ShipId): WalkMap | null {
  const walk = SHIP_WALKS[ship];
  if (!walk) return null;
  if (!walk.interior) return walk.deck;
  let map = merged.get(ship);
  if (!map) {
    map = withInterior(walk.deck, walk.interior);
    merged.set(ship, map);
  }
  return map;
}

/** A ship's interior, or null for a ship you cannot go inside. */
export function interiorFor(ship: ShipId): InteriorMap | null {
  return SHIP_WALKS[ship]?.interior ?? null;
}

/** A ship's deck spots for the Places panel (none: no spots). */
export function spotsFor(ship: ShipId): readonly DeckSpot[] {
  return SHIP_WALKS[ship]?.spots ?? [];
}
