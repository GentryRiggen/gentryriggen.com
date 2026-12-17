import {
  ARSENAL,
  CARD_IDS,
  DECK_RULES,
  cardDef,
  factionOf,
} from "../../battle/cards";
import { FACTION_IDS } from "../../battle/factions";
import type { CardId } from "../../battle/types";
import {
  PRESET_DECKS,
  RATTLE_RUSH,
  STARTER_BY_FACTION,
  STARTER_DECKS,
  copies,
} from "../presets";
import {
  canAdd,
  copiesOf,
  deckProblems,
  isDeckValid,
  isNeutral,
  manaCurve,
  offFaction,
  pluralName,
  sortedCards,
} from "../rules";
import { fitsClearance } from "../tiers";

/** A legal Brass Legion deck: its own cards and Neutral ones. */
const LEGAL: CardId[] = [
  ...copies(2, "bulwark"),
  ...copies(2, "mortar"),
  ...copies(2, "barrage"),
  ...copies(2, "artillery"),
  ...copies(2, "militia"),
  ...copies(2, "brawler"),
  ...copies(2, "fieldRepair"),
  ...copies(1, "flare"),
  ...copies(2, "loader"),
  ...copies(2, "breacher"),
  ...copies(1, "rangingShot"),
];

describe("deck rules", () => {
  it("accepts a legal deck", () => {
    expect(LEGAL).toHaveLength(DECK_RULES.size);
    expect(deckProblems(LEGAL, "brass")).toEqual([]);
    expect(isDeckValid(LEGAL, "brass")).toBe(true);
  });

  it("needs exactly 20 cards", () => {
    expect(deckProblems(LEGAL.slice(0, 18), "brass")).toEqual([
      "Add 2 more cards",
    ]);
    expect(deckProblems([], "brass")).toEqual(["Add 20 cards"]);
    expect(deckProblems([...LEGAL, "flare"], "brass")).toEqual([
      "Take out 1 card",
    ]);
  });

  it("allows at most 2 of any card, named in the plural", () => {
    const three = [...LEGAL.slice(0, 19), "bulwark"] as CardId[];
    expect(deckProblems(three, "brass")).toEqual([
      "Only 2 Bulwarks fit in a deck",
    ]);
    const guns = [...LEGAL.slice(0, 19), "artillery" as const];
    expect(deckProblems(guns, "brass")).toContain(
      "Only 2 Artillery fit in a deck"
    );
  });

  it("holds one faction plus Neutral", () => {
    // Neutral cards go in any faction's deck.
    for (const faction of FACTION_IDS) {
      expect(offFaction(LEGAL, faction).every((id) => !isNeutral(id))).toBe(
        true
      );
    }
    // The same deck is no Rattlers deck: its Brass cards are strangers.
    expect(isDeckValid(LEGAL, "rattlers")).toBe(false);
    expect(offFaction(LEGAL, "rattlers")).toEqual([
      "artillery",
      "bulwark",
      "mortar",
      "breacher",
      "loader",
      "barrage",
      "rangingShot",
    ]);
  });

  it("names the off-faction cards, each once", () => {
    const mixed: CardId[] = [
      ...LEGAL.slice(0, 16),
      ...copies(2, "stalker"),
      ...copies(2, "scout"),
    ];
    expect(mixed).toHaveLength(20);
    expect(deckProblems(mixed, "brass")).toEqual([
      "Not Brass Legion cards: take out Scouts and Stalkers",
    ]);
    expect(deckProblems([...LEGAL.slice(0, 19), "emp"], "brass")).toEqual([
      "Not Brass Legion cards: take out EMPs",
    ]);
  });

  it("lists every problem at once, size first", () => {
    const bad: CardId[] = [
      ...copies(3, "scout"),
      ...copies(1, "stalker"),
      ...copies(1, "artillery"),
    ];
    expect(deckProblems(bad, "rattlers")).toEqual([
      "Add 15 more cards",
      "Only 2 Scouts fit in a deck",
      "Not Red Rattlers cards: take out Stalkers and Artillery",
    ]);
  });

  it("counts unknown cards as a problem, never as cards", () => {
    const junk = [...LEGAL.slice(0, 19), "torpedo"] as unknown as CardId[];
    expect(deckProblems(junk, "brass")).toEqual([
      "Take out 1 unknown card",
      "Add 1 more card",
    ]);
  });

  it("adds a card only under the size and copy limits, from the pool", () => {
    expect(canAdd(LEGAL.slice(0, 19), "flare", "brass")).toBe(true);
    expect(canAdd(LEGAL, "militia", "brass")).toBe(false);
    expect(canAdd(copies(2, "scout"), "scout", "rattlers")).toBe(false);
    // Neutral cards in any deck; another faction's card never.
    for (const faction of FACTION_IDS) {
      expect(canAdd([], "brawler", faction)).toBe(true);
    }
    expect(canAdd(LEGAL.slice(0, 19), "stalker", "brass")).toBe(false);
    expect(canAdd([], "stalker", "quiet")).toBe(true);
  });

  it("counts copies, the curve and the deck order", () => {
    expect(copiesOf(LEGAL, "bulwark")).toBe(2);
    expect(copiesOf(LEGAL, "decoy")).toBe(0);
    // Costs 0, 1, 2, 3, 4, 5+.
    expect(manaCurve(LEGAL)).toEqual([0, 4, 8, 4, 2, 2]);
    expect(manaCurve(LEGAL).reduce((a, b) => a + b, 0)).toBe(20);
    const sorted = sortedCards(LEGAL);
    expect(sorted[0]).toBe("flare");
    expect(sorted[sorted.length - 1]).toBe("artillery");
  });

  it("names every card in the plural", () => {
    for (const id of CARD_IDS) {
      expect(pluralName(id)).toMatch(new RegExp(`^${cardDef(id).name}`));
    }
    expect(pluralName("decoy")).toBe("Holo Decoys");
    expect(pluralName("artillery")).toBe("Artillery");
    expect(pluralName("militia")).toBe("Militia");
  });
});

describe("preset decks", () => {
  it("are four decks legal, with names, one per faction", () => {
    expect(PRESET_DECKS).toHaveLength(4);
    expect(PRESET_DECKS.map((p) => p.faction)).toEqual(FACTION_IDS);
    for (const preset of PRESET_DECKS) {
      expect({
        name: preset.name,
        problems: deckProblems(preset.cards, preset.faction),
      }).toEqual({ name: preset.name, problems: [] });
      expect(STARTER_BY_FACTION[preset.faction]).toBe(preset);
    }
  });

  it("each lean on their own faction's cards", () => {
    expect(PRESET_DECKS.map((p) => p.name)).toEqual([
      "Iron Line",
      "Rattle Rush",
      "Still Water",
      "Long Watch",
    ]);
    for (const preset of PRESET_DECKS) {
      const own = preset.cards.filter((id) => factionOf(id) === preset.faction);
      expect(own.length).toBeGreaterThanOrEqual(7);
    }
  });

  it("fill a new player's three slots with three factions", () => {
    expect(STARTER_DECKS.map((p) => p.name)).toEqual([
      "Rattle Rush",
      "Iron Line",
      "Still Water",
    ]);
    expect(new Set(STARTER_DECKS.map((p) => p.faction)).size).toBe(3);
  });
});

describe("special cards in a deck (0.22.0)", () => {
  // The starter without one of its light cards: room for one more.
  const base = [...RATTLE_RUSH.cards];
  base.splice(base.indexOf("militia"), 1);
  const withWrecker = [...base, "wrecker" as const];

  it("goes in only once it is owned", () => {
    expect(deckProblems(withWrecker, "rattlers")).toEqual([
      "Wrecker isn't yours yet: buy it or take it out",
    ]);
    expect(deckProblems(withWrecker, "rattlers", ["wrecker"])).toEqual([]);
    expect(canAdd(base, "wrecker", "rattlers")).toBe(false);
    expect(canAdd(base, "wrecker", "rattlers", ["wrecker"])).toBe(true);
    const both = [...base.slice(1), "wrecker", "allIn"] as CardId[];
    expect(deckProblems(both, "rattlers")).toEqual([
      expect.stringMatching(/and .* aren't yours yet: buy them or take them/),
    ]);
  });

  it("stays in its own faction's pool", () => {
    expect(deckProblems([...base, "wraith"], "rattlers", ["wraith"])).toEqual([
      "Not Red Rattlers cards: take out Wraiths",
    ]);
  });
});

describe("heavy cards (0.60.0)", () => {
  it("no longer have a cap: the dearest legal deck can be built", () => {
    for (const faction of FACTION_IDS) {
      const owned = ARSENAL[faction];
      const dearest = [...CARD_IDS]
        .filter((id) => canAdd([], id, faction, owned))
        .sort((a, b) => cardDef(b).cost - cardDef(a).cost)
        .flatMap((id) => [id, id])
        .slice(0, DECK_RULES.size);
      expect(deckProblems(dearest, faction, owned)).toEqual([]);
      expect(fitsClearance(dearest, 6)).toBe(false);
    }
  });
});
