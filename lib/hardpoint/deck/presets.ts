/**
 * The preset decks (0.14.0): one starter per faction, each legal, each
 * playing to its faction's trait. They fill a new player's deck slots, so
 * a battle is one tap away, and the faction matrix sim
 * (lib/hardpoint/deck/__tests__/matrix.test.ts) plays them against each
 * other.
 *
 * A faction's pool is four cards of its own and four Neutral ones, so a
 * 15-card deck holds two of each but one. Each starter picks that one.
 *
 * Starters are Clearance 1 (0.19.0): at most 3 tier 2 cards and no tier
 * 3. Brass, the Quiet and Overwatch each gave up a Brawler for it, the
 * Rattlers a Lancer (0.22.4). The commanders still carry that card
 * (`COMMANDER_DECKS`), and a ranked commander trims a heavy card at par C1
 * (../deck/tiers.ts `fitDeck`): back to the starter, but for the
 * Rattlers, who keep both Lancers and give up a Brawler.
 *
 * Which card each starter gives up is balance (0.22.4, the faction matrix
 * in ./__tests__/matrix.test.ts): with two Lancers the Rattlers beat the
 * Quiet only half the time, and with two Brawlers Brass beat Overwatch.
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

/** Brass Legion: Bulwarks up front, Mortars and Artillery behind. */
export const IRON_LINE: DeckPreset = {
  name: "Iron Line",
  faction: "brass",
  cards: [
    ...copies(2, "bulwark"),
    ...copies(2, "mortar"),
    ...copies(2, "barrage"),
    ...copies(2, "artillery"),
    ...copies(2, "militia"),
    ...copies(1, "brawler"),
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
    ...copies(1, "lancer"),
    ...copies(2, "overcharge"),
    ...copies(2, "militia"),
    ...copies(2, "brawler"),
    ...copies(2, "fieldRepair"),
    ...copies(2, "flare"),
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
    ...copies(1, "brawler"),
    ...copies(2, "fieldRepair"),
    ...copies(2, "flare"),
  ],
};

/**
 * Overwatch: Spotters, Scans and Flares find them, drones and the gun
 * finish. Two Flares: with one Flare the Rattlers won only about a third
 * of their games against it.
 */
export const LONG_WATCH: DeckPreset = {
  name: "Long Watch",
  faction: "overwatch",
  cards: [
    ...copies(2, "picket"),
    ...copies(2, "spotter"),
    ...copies(2, "dronebay"),
    ...copies(2, "scan"),
    ...copies(2, "militia"),
    ...copies(1, "brawler"),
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
 * What each faction's commanders carry (0.19.0): the starter with the
 * heavy card it gave up back, for a filler, as every deck was before
 * Clearance (Brass's was the starter until 0.22.4, the one deck that
 * didn't grow at Clearance 2, and it fell behind there). Practice plays
 * it as it is; ranked trims it to the opponent's par.
 */
export const COMMANDER_DECKS: Readonly<Record<FactionId, readonly CardId[]>> = {
  brass: swapCard(IRON_LINE.cards, "militia", "brawler"),
  rattlers: swapCard(RATTLE_RUSH.cards, "flare", "lancer"),
  quiet: swapCard(STILL_WATER.cards, "flare", "brawler"),
  overwatch: swapCard(LONG_WATCH.cards, "militia", "brawler"),
};

/** A deck with `drop` swapped out for `add`, card for card, in order. */
function swapAll(
  cards: readonly CardId[],
  drop: readonly CardId[],
  add: readonly CardId[]
): CardId[] {
  return drop.reduce<CardId[]>(
    (deck, id, i) => swapCard(deck, id, add[i]),
    [...cards]
  );
}

/**
 * What the four leaders carry (0.22.0): their commanders' deck with the
 * faction's unique cards in, two of the first and one of the second, for
 * the filler they replace. They fight from Captain up, where par allows
 * one tier 3 card, so ranked trims nothing (`fitDeck`) until a lower par.
 * Marshal Vane keeps one Artillery and two Brawlers (the Brass deck
 * before 0.22.4): with two Artillery and the Cathedral Brass's leader
 * beat Overwatch's. Each carries one to three of its faction's combo
 * cards too (0.38.0, 0.39.0).
 */
export const LEADER_DECKS: Readonly<Record<FactionId, readonly CardId[]>> = {
  brass: swapAll(
    COMMANDER_DECKS.brass,
    ["artillery", "flare", "flare", "brawler"],
    ["holdTheLine", "holdTheLine", "cathedral", "grudge"]
  ),
  rattlers: swapAll(
    COMMANDER_DECKS.rattlers,
    ["flare", "militia", "militia", "brawler", "brawler", "fieldRepair"],
    ["wrecker", "wrecker", "allIn", "ripsaw", "chainGun", "scavenger"]
  ),
  quiet: swapAll(
    COMMANDER_DECKS.quiet,
    ["flare", "militia", "militia", "decoy", "brawler"],
    ["wraith", "wraith", "blackout", "sleeper", "rigged"]
  ),
  overwatch: swapAll(
    COMMANDER_DECKS.overwatch,
    ["militia", "flare", "fieldRepair", "brawler", "scan"],
    ["hunterKiller", "hunterKiller", "orbitalLance", "railGun", "tripwire"]
  ),
};
