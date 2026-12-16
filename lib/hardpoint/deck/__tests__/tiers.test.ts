import { CARD_IDS, DECK_RULES, costOf } from "../../battle/cards";
import { FACTION_IDS } from "../../battle/factions";
import { COMMANDER_DECKS, STARTER_BY_FACTION, copies } from "../presets";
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
      6, 7, 8, 8, 9, 10, 10, 11, 12, 12,
    ]);
    expect(CLEARANCE_CAPS.map((c) => c.tier3)).toEqual([
      0, 0, 0, 1, 1, 1, 2, 2, 2, 3,
    ]);
    expect(capsAt(0)).toEqual(capsAt(1));
    expect(capsAt(99)).toEqual(capsAt(MAX_CLEARANCE));
  });

  it("names the cap a deck breaks, in plain words", () => {
    const heavy = copies(7, "lancer");
    expect(tierCounts(heavy)).toEqual({ tier2: 7, tier3: 0 });
    expect(clearanceProblems(heavy, 1)).toEqual([
      "Clearance 1 allows 6 tier 2 cards; this deck has 7",
    ]);
    expect(clearanceProblems(heavy, 2)).toEqual([]);
    expect(clearanceNeeded(heavy)).toBe(2);
  });

  it("stops adding a heavy card at its cap; tier 1 is never capped", () => {
    const six = copies(6, "lancer");
    expect(hasRoomFor(six, "brawler", 1)).toBe(false);
    expect(hasRoomFor(six, "brawler", 2)).toBe(true);
    expect(hasRoomFor(copies(15, "scout"), "scout", 1)).toBe(true);
  });

  it("starters are Clearance 1; commanders carry Clearance 2 decks", () => {
    for (const f of FACTION_IDS) {
      expect(clearanceNeeded(STARTER_BY_FACTION[f].cards)).toBe(1);
      expect(clearanceNeeded(COMMANDER_DECKS[f])).toBeLessThanOrEqual(2);
    }
  });

  it("trims a commander's deck to par C1, and leaves it alone above it", () => {
    for (const f of FACTION_IDS) {
      const trimmed = fitDeck(COMMANDER_DECKS[f], f, 1);
      expect(clearanceNeeded(trimmed)).toBe(1);
      expect(trimmed).toHaveLength(DECK_RULES.size);
      expect(fitDeck(COMMANDER_DECKS[f], f, 2)).toEqual([
        ...COMMANDER_DECKS[f],
      ]);
    }
  });
});
