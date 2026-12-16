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
const COMMANDER_15: Readonly<Record<FactionId, readonly CardId[]>> = {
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
const LEADER_15: Readonly<Record<FactionId, readonly CardId[]>> = {
  brass: swapAll(
    COMMANDER_15.brass,
    ["artillery", "flare", "flare", "brawler"],
    ["holdTheLine", "holdTheLine", "cathedral", "grudge"]
  ),
  rattlers: swapAll(
    COMMANDER_15.rattlers,
    ["flare", "militia", "militia", "brawler", "brawler", "fieldRepair"],
    ["wrecker", "wrecker", "allIn", "ripsaw", "chainGun", "scavenger"]
  ),
  quiet: swapAll(
    COMMANDER_15.quiet,
    ["flare", "militia", "militia", "decoy", "brawler"],
    ["wraith", "wraith", "blackout", "sleeper", "rigged"]
  ),
  overwatch: swapAll(
    COMMANDER_15.overwatch,
    ["militia", "flare", "fieldRepair", "brawler", "scan"],
    ["hunterKiller", "hunterKiller", "orbitalLance", "railGun", "tripwire"]
  ),
};

/** TEST: five more cards for every deck. */
const LIEUTENANT_MORE: Readonly<Record<FactionId, readonly CardId[]>> = {
  brass: ["loader", "breacher", "rangingShot", "holdTheLine", "bulwark"],
  rattlers: ["scavenger", "scavenger", "getaway", "chainGun", "lancer"],
  quiet: ["knife", "sleeper", "sleeper", "rigged", "turncoat"],
  overwatch: ["tripwire", "fireControl", "rerun", "hunterKiller", "tripwire"],
};
const LEADER_MORE: Readonly<Record<FactionId, readonly CardId[]>> = {
  brass: ["loader", "breacher", "rangingShot", "brawler", "flare"],
  rattlers: ["scavenger", "chainGun", "getaway", "militia", "brawler"],
  quiet: ["knife", "knife", "sleeper", "turncoat", "brawler"],
  overwatch: ["tripwire", "fireControl", "rerun", "scan", "brawler"],
};
const both = (
  base: Readonly<Record<FactionId, readonly CardId[]>>,
  more: Readonly<Record<FactionId, readonly CardId[]>>
): Readonly<Record<FactionId, readonly CardId[]>> => ({
  brass: [...base.brass, ...more.brass],
  rattlers: [...base.rattlers, ...more.rattlers],
  quiet: [...base.quiet, ...more.quiet],
  overwatch: [...base.overwatch, ...more.overwatch],
});
const found = (list: string) => list.split(" ") as CardId[];
export const COMMANDER_DECKS: Readonly<Record<FactionId, readonly CardId[]>> = {
  ...both(COMMANDER_15, LIEUTENANT_MORE),
  brass: found(
    "artillery barrage barrage brawler brawler breacher breacher bulwark bulwark fieldRepair fieldRepair grudge grudge holdTheLine holdTheLine loader loader militia militia mortar"
  ),
  rattlers: found(
    "brawler chainGun chainGun fieldRepair flare flare getaway getaway lancer lancer militia militia overcharge overcharge scavenger scavenger scout scout strider wrecker"
  ),
};
export const LEADER_DECKS: Readonly<Record<FactionId, readonly CardId[]>> = {
  ...both(LEADER_15, LEADER_MORE),
  brass: found(
    "artillery barrage barrage brawler breacher bulwark bulwark cathedral cathedral fieldRepair fieldRepair grudge grudge holdTheLine holdTheLine loader loader militia mortar rangingShot"
  ),
  overwatch: found(
    "brawler dronebay dronebay fieldRepair fireControl flare flare hunterKiller orbitalLance picket picket railGun railGun rerun scan scan spotter spotter tripwire tripwire"
  ),
};

/** TEST: you bring the leader's deck, as the faction's own or in a slot. */
const full = (preset: DeckPreset): DeckPreset => ({
  ...preset,
  cards: LEADER_DECKS[preset.faction],
});
export const PRESET_DECKS: readonly DeckPreset[] = [
  full(IRON_LINE),
  full(RATTLE_RUSH),
  full(STILL_WATER),
  full(LONG_WATCH),
];
export const STARTER_BY_FACTION: Readonly<Record<FactionId, DeckPreset>> = {
  brass: full(IRON_LINE),
  rattlers: full(RATTLE_RUSH),
  quiet: full(STILL_WATER),
  overwatch: full(LONG_WATCH),
};
export const STARTER_DECKS: readonly DeckPreset[] = [
  full(RATTLE_RUSH),
  full(IRON_LINE),
  full(STILL_WATER),
];
