import { CARD_IDS, costOf } from "../../battle/cards";
import { FACTION_IDS } from "../../battle/factions";
import type { CardId } from "../../battle/types";
import {
  COMMANDER_DECKS,
  STARTER_BY_FACTION,
  copies,
  swapCard,
} from "../presets";
import {
  CARD_TIERS,
  CLEARANCE_CAPS,
  MAX_CLEARANCE,
  capsAt,
  clearanceNeeded,
  clearanceProblems,
  fitDeck,
  hasRoomFor,
  tierCounts,
  tierOf,
} from "../tiers";

const sorted = (cards: readonly CardId[]) => [...cards].sort();

describe("card tiers", () => {
  it("gives every card a tier, by cost bands but for Barrage and Artillery", () => {
    for (const id of CARD_IDS) {
      const byCost = costOf(id) <= 2 ? 1 : costOf(id) <= 4 ? 2 : 3;
      const expected = id === "barrage" ? 1 : id === "artillery" ? 2 : byCost;
      expect([id, tierOf(id)]).toEqual([id, expected]);
    }
    expect(Object.keys(CARD_TIERS).sort()).toEqual([...CARD_IDS].sort());
  });

  it("follows the design's table, C1 to C10", () => {
    expect(CLEARANCE_CAPS.map((c) => c.tier2)).toEqual([
      3, 4, 5, 5, 6, 7, 7, 8, 9, 9,
    ]);
    expect(CLEARANCE_CAPS.map((c) => c.tier3)).toEqual([
      0, 0, 0, 1, 1, 1, 2, 2, 2, 3,
    ]);
    expect(capsAt(0)).toEqual(capsAt(1));
    expect(capsAt(99)).toEqual(capsAt(MAX_CLEARANCE));
  });

  it("names the cap a deck breaks, in plain words", () => {
    const heavy = [...copies(2, "lancer"), ...copies(2, "brawler")];
    expect(tierCounts(heavy)).toEqual({ tier2: 4, tier3: 0 });
    expect(clearanceProblems(heavy, 1)).toEqual([
      "Clearance 1 allows 3 tier 2 cards; this deck has 4",
    ]);
    expect(clearanceProblems(heavy, 2)).toEqual([]);
    expect(clearanceNeeded(heavy)).toBe(2);
  });

  it("stops adding a heavy card at its cap; tier 1 is never capped", () => {
    const three = [...copies(2, "lancer"), "brawler" as const];
    expect(hasRoomFor(three, "brawler", 1)).toBe(false);
    expect(hasRoomFor(three, "brawler", 2)).toBe(true);
    expect(hasRoomFor(copies(15, "scout"), "scout", 1)).toBe(true);
  });

  it("starters are Clearance 1; commanders carry one heavy card more", () => {
    for (const f of FACTION_IDS) {
      expect(clearanceNeeded(STARTER_BY_FACTION[f].cards)).toBe(1);
      expect(clearanceNeeded(COMMANDER_DECKS[f])).toBeLessThanOrEqual(2);
    }
  });

  it("trims a commander's deck to the starter at par C1, never above it", () => {
    for (const f of FACTION_IDS) {
      // The Rattlers' starter gave up a Lancer (0.22.4), but a trim gives
      // up a Neutral heavy card first: their commanders keep both Lancers.
      const starter =
        f === "rattlers"
          ? swapCard(STARTER_BY_FACTION[f].cards, "brawler", "lancer")
          : STARTER_BY_FACTION[f].cards;
      expect(clearanceNeeded(fitDeck(COMMANDER_DECKS[f], f, 1))).toBe(1);
      expect(sorted(fitDeck(COMMANDER_DECKS[f], f, 1))).toEqual(
        sorted(starter)
      );
      expect(fitDeck(COMMANDER_DECKS[f], f, 2)).toEqual([
        ...COMMANDER_DECKS[f],
      ]);
    }
  });
});
