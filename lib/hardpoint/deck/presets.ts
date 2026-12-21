/**
 * The preset decks (0.14.0; 20 cards since 0.47.0): one starter per
 * faction, each legal, each playing to its faction's trait. They fill a new
 * player's deck slots, so a battle is one tap away, and the faction matrix
 * sim (lib/hardpoint/deck/__tests__/matrix.test.ts) plays them against each
 * other.
 *
 * Which cards are in is balance: every list here was found by playing
 * thousands of computer battles and keeping the swaps that brought the
 * pairings closer to even, with each faction a little ahead of the one it
 * counters. Change one and the matrix has to be run again.
 *
 * Starters are Clearance 1 (0.19.0): at most 6 tier 2 cards and no tier 3
 * (./tiers.ts). They hold combo cards too: a hand of four is where those
 * shine.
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

/** Brass Legion: a front line that holds, big guns behind it. */
export const IRON_LINE: DeckPreset = {
  name: "Iron Line",
  faction: "brass",
  cards: [
    "artillery",
    ...copies(2, "barrage"),
    ...copies(2, "brawler"),
    "breacher",
    ...copies(2, "bulwark"),
    ...copies(2, "fieldRepair"),
    "flare",
    ...copies(2, "grudge"),
    ...copies(2, "loader"),
    ...copies(2, "militia"),
    ...copies(2, "mortar"),
    "rangingShot",
  ],
};

/** Red Rattlers: cheap mechs that hit the turn they land. */
export const RATTLE_RUSH: DeckPreset = {
  name: "Rattle Rush",
  faction: "rattlers",
  cards: [
    ...copies(2, "brawler"),
    "chainGun",
    ...copies(2, "fieldRepair"),
    ...copies(2, "flare"),
    "getaway",
    ...copies(2, "lancer"),
    ...copies(2, "militia"),
    "overcharge",
    "ripsaw",
    ...copies(2, "scavenger"),
    ...copies(2, "scout"),
    ...copies(2, "strider"),
  ],
};

/** The Quiet: mechs nobody sees, fakes and jams. */
export const STILL_WATER: DeckPreset = {
  name: "Still Water",
  faction: "quiet",
  cards: [
    ...copies(2, "brawler"),
    ...copies(2, "decoy"),
    ...copies(2, "emp"),
    ...copies(2, "fieldRepair"),
    ...copies(2, "flare"),
    ...copies(2, "knife"),
    ...copies(2, "militia"),
    "rigged",
    "shade",
    ...copies(2, "sleeper"),
    ...copies(2, "stalker"),
  ],
};

/** Overwatch: Spotters and Scans find them, drones and the gun finish. */
export const LONG_WATCH: DeckPreset = {
  name: "Long Watch",
  faction: "overwatch",
  cards: [
    "brawler",
    ...copies(2, "dronebay"),
    ...copies(2, "fieldRepair"),
    ...copies(2, "fireControl"),
    ...copies(2, "flare"),
    ...copies(2, "militia"),
    ...copies(2, "picket"),
    "railGun",
    ...copies(2, "rerun"),
    "scan",
    "spotter",
    ...copies(2, "tripwire"),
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

/** A deck with one card fewer of `drop` and one more of `add`. */
export function swapCard(
  cards: readonly CardId[],
  drop: CardId,
  add: CardId
): CardId[] {
  const out = [...cards];
  const at = out.indexOf(drop);
  if (at >= 0) out.splice(at, 1);
  return [...out, add];
}

/**
 * What each faction's commanders carry (0.19.0): a deck for Clearance 2, at
 * most 7 tier 2 cards and nothing from the Arsenal. Practice plays it as it
 * is; ranked trims it to the opponent's par (./tiers.ts `fitDeck`).
 */
export const COMMANDER_DECKS: Readonly<Record<FactionId, readonly CardId[]>> = {
  // 0.88.0: two Ranging Shots for the two Flares. With the Flares Brass won
  // 37% against the Quiet's C2 deck, an even pairing; now 50%, and 50%
  // against the Rattlers (its counter) and 43% against Overwatch (theirs).
  brass: [
    ...copies(2, "barrage"),
    ...copies(2, "brawler"),
    ...copies(2, "breacher"),
    ...copies(2, "bulwark"),
    ...copies(2, "fieldRepair"),
    ...copies(2, "grudge"),
    ...copies(2, "loader"),
    ...copies(2, "militia"),
    ...copies(2, "mortar"),
    ...copies(2, "rangingShot"),
  ],
  rattlers: [
    ...copies(2, "brawler"),
    ...copies(2, "chainGun"),
    ...copies(2, "fieldRepair"),
    ...copies(2, "flare"),
    ...copies(2, "lancer"),
    ...copies(2, "militia"),
    ...copies(2, "overcharge"),
    "ripsaw",
    "scavenger",
    ...copies(2, "scout"),
    ...copies(2, "strider"),
  ],
  quiet: [
    ...copies(2, "brawler"),
    ...copies(2, "decoy"),
    ...copies(2, "emp"),
    ...copies(2, "fieldRepair"),
    ...copies(2, "flare"),
    ...copies(2, "knife"),
    ...copies(2, "militia"),
    ...copies(2, "rigged"),
    "shade",
    ...copies(2, "sleeper"),
    "stalker",
  ],
  overwatch: [
    ...copies(2, "brawler"),
    ...copies(2, "dronebay"),
    ...copies(2, "fieldRepair"),
    "fireControl",
    ...copies(2, "flare"),
    ...copies(2, "militia"),
    ...copies(2, "picket"),
    "railGun",
    ...copies(2, "rerun"),
    "scan",
    "spotter",
    ...copies(2, "tripwire"),
  ],
};

/**
 * The seconds (0.86.0): each faction's second lieutenant and its second
 * from Captain up, each in a style of its own so a new face plays
 * differently from its faction-mate. Legal at Clearance 2 like every
 * ladder commander's; no unique cards (only the leaders carry those).
 */
export const SECOND_DECKS = {
  // Rev it up and run: cheap bodies, revving combo cards.
  ratchet: [
    ...copies(2, "scout"),
    ...copies(2, "strider"),
    ...copies(2, "lancer"),
    ...copies(2, "chainGun"),
    ...copies(2, "ripsaw"),
    ...copies(2, "scavenger"),
    ...copies(2, "getaway"),
    ...copies(2, "overcharge"),
    ...copies(2, "militia"),
    "brawler",
    "flare",
  ],
  // Traps and turncoats: nothing is where it seems.
  teller: [
    ...copies(2, "decoy"),
    ...copies(2, "rigged"),
    "turncoat",
    ...copies(2, "emp"),
    ...copies(2, "stalker"),
    ...copies(2, "sleeper"),
    ...copies(2, "knife"),
    ...copies(2, "shade"),
    "brawler",
    ...copies(2, "militia"),
    "fieldRepair",
    "flare",
  ],
  // Big guns behind a short wall.
  odell: [
    ...copies(2, "artillery"),
    ...copies(2, "mortar"),
    ...copies(2, "barrage"),
    "rangingShot",
    ...copies(2, "bulwark"),
    ...copies(2, "loader"),
    ...copies(2, "breacher"),
    "grudge",
    ...copies(2, "militia"),
    ...copies(2, "brawler"),
    ...copies(2, "fieldRepair"),
  ],
  // The swarm: many small bodies and drone bays.
  imre: [
    ...copies(2, "dronebay"),
    ...copies(2, "picket"),
    ...copies(2, "spotter"),
    ...copies(2, "scan"),
    ...copies(2, "rerun"),
    ...copies(2, "tripwire"),
    "fireControl",
    ...copies(2, "militia"),
    "brawler",
    ...copies(2, "flare"),
    ...copies(2, "fieldRepair"),
  ],
  // Heavy hitters, nothing light: everything lands hard.
  gristle: [
    ...copies(2, "ripsaw"),
    ...copies(2, "chainGun"),
    ...copies(2, "lancer"),
    "brawler",
    "getaway",
    ...copies(2, "overcharge"),
    ...copies(2, "scavenger"),
    ...copies(2, "strider"),
    ...copies(2, "fieldRepair"),
    ...copies(2, "militia"),
    ...copies(2, "flare"),
  ],
  // Ghosts: face-down threats and things that aren't there.
  hollis: [
    ...copies(2, "shade"),
    ...copies(2, "stalker"),
    ...copies(2, "decoy"),
    ...copies(2, "emp"),
    ...copies(2, "sleeper"),
    ...copies(2, "knife"),
    ...copies(2, "turncoat"),
    ...copies(2, "militia"),
    ...copies(2, "fieldRepair"),
    ...copies(2, "flare"),
  ],
} as const satisfies Readonly<Record<string, readonly CardId[]>>;

/**
 * What the four leaders carry (0.22.0): a deck with both of the faction's
 * Arsenal cards in, legal at Captain's par (at most 10 tier 2 cards and one
 * tier 3), since they fight from Captain up.
 */
export const LEADER_DECKS: Readonly<Record<FactionId, readonly CardId[]>> = {
  brass: [
    "artillery",
    ...copies(2, "barrage"),
    "brawler",
    "breacher",
    ...copies(2, "bulwark"),
    "cathedral",
    ...copies(2, "fieldRepair"),
    "flare",
    ...copies(2, "grudge"),
    "holdTheLine",
    "loader",
    ...copies(2, "militia"),
    ...copies(2, "mortar"),
    "rangingShot",
  ],
  rattlers: [
    "allIn",
    ...copies(2, "brawler"),
    ...copies(2, "chainGun"),
    "fieldRepair",
    "getaway",
    ...copies(2, "lancer"),
    ...copies(2, "militia"),
    "overcharge",
    ...copies(2, "ripsaw"),
    "scavenger",
    ...copies(2, "scout"),
    "strider",
    ...copies(2, "wrecker"),
  ],
  quiet: [
    "blackout",
    "brawler",
    ...copies(2, "decoy"),
    ...copies(2, "emp"),
    "fieldRepair",
    "flare",
    ...copies(2, "knife"),
    "militia",
    ...copies(2, "rigged"),
    ...copies(2, "shade"),
    "sleeper",
    ...copies(2, "stalker"),
    "turncoat",
    "wraith",
  ],
  overwatch: [
    "brawler",
    ...copies(2, "dronebay"),
    "fieldRepair",
    ...copies(2, "fireControl"),
    ...copies(2, "flare"),
    ...copies(2, "hunterKiller"),
    ...copies(2, "militia"),
    "orbitalLance",
    ...copies(2, "picket"),
    "railGun",
    ...copies(2, "scan"),
    "spotter",
    "tripwire",
  ],
};
