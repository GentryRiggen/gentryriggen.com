import { CARD_IDS, DECK_RULES, cardDef } from "../../battle/cards";
import type { CardId } from "../../battle/types";
import { PRESET_DECKS, copies } from "../presets";
import {
  canAdd,
  copiesOf,
  deckProblems,
  doctrinesOf,
  isDeckValid,
  manaCurve,
  pluralName,
  sortedCards,
} from "../rules";

/** A legal Assault and Siege deck. */
const LEGAL: CardId[] = [
  ...copies(2, "scout"),
  ...copies(2, "strider"),
  ...copies(2, "lancer"),
  ...copies(2, "brawler"),
  ...copies(2, "fieldRepair"),
  ...copies(2, "artillery"),
  ...copies(2, "spotter"),
  ...copies(1, "barrage"),
];

describe("deck rules", () => {
  it("accepts a legal deck", () => {
    expect(LEGAL).toHaveLength(DECK_RULES.size);
    expect(deckProblems(LEGAL)).toEqual([]);
    expect(isDeckValid(LEGAL)).toBe(true);
  });

  it("needs exactly 15 cards", () => {
    expect(deckProblems(LEGAL.slice(0, 13))).toEqual([
      "Needs 15 cards (has 13)",
    ]);
    expect(deckProblems([])).toEqual(["Needs 15 cards (has 0)"]);
    expect(deckProblems([...LEGAL, "barrage"])).toEqual([
      "Only 15 cards: remove 1 (has 16)",
    ]);
  });

  it("allows at most 2 of any card, named in the plural", () => {
    const three = [...LEGAL.slice(0, 14), "lancer"] as CardId[];
    expect(deckProblems(three)).toEqual(["Max 2 Lancers"]);
    const decoys = [...LEGAL.slice(0, 12), ...copies(3, "artillery")];
    expect(deckProblems(decoys)).toContain("Max 2 Artillery");
  });

  it("allows 2 doctrines, Neutral free, and names the smallest to drop", () => {
    // Assault 6, Siege 5, Shadow 2: drop Shadow or Siege.
    const mixed: CardId[] = [
      ...LEGAL.slice(0, 6),
      ...copies(2, "brawler"),
      ...copies(2, "artillery"),
      ...copies(2, "spotter"),
      ...copies(1, "barrage"),
      ...copies(2, "stalker"),
    ];
    expect(mixed).toHaveLength(15);
    expect(doctrinesOf(mixed)).toEqual(["assault", "shadow", "siege"]);
    expect(deckProblems(mixed)).toEqual([
      "Only 2 doctrines: remove Shadow or Siege",
    ]);
    // Neutral cards never count.
    expect(doctrinesOf(copies(2, "brawler"))).toEqual([]);
  });

  it("lists every problem at once, size first", () => {
    const bad: CardId[] = [
      ...copies(3, "scout"),
      ...copies(1, "stalker"),
      ...copies(1, "artillery"),
    ];
    expect(deckProblems(bad)).toEqual([
      "Needs 15 cards (has 5)",
      "Max 2 Scouts",
      "Only 2 doctrines: remove Shadow or Siege",
    ]);
  });

  it("counts unknown cards as a problem, never as cards", () => {
    const junk = [...LEGAL.slice(0, 14), "torpedo"] as unknown as CardId[];
    expect(deckProblems(junk)).toEqual([
      "Unknown cards: 1",
      "Needs 15 cards (has 14)",
    ]);
  });

  it("adds a card only under the size and copy limits", () => {
    expect(canAdd(LEGAL.slice(0, 14), "barrage")).toBe(true);
    expect(canAdd(LEGAL, "dronebay")).toBe(false);
    expect(canAdd(copies(2, "scout"), "scout")).toBe(false);
    // A third doctrine may go in; the builder lists it as a problem.
    expect(canAdd(LEGAL.slice(0, 14), "stalker")).toBe(true);
  });

  it("counts copies, the curve and the deck order", () => {
    expect(copiesOf(LEGAL, "scout")).toBe(2);
    expect(copiesOf(LEGAL, "decoy")).toBe(0);
    // Costs 0, 1, 2, 3, 4, 5+.
    expect(manaCurve(LEGAL)).toEqual([0, 2, 6, 5, 0, 2]);
    expect(manaCurve(LEGAL).reduce((a, b) => a + b, 0)).toBe(15);
    const sorted = sortedCards(LEGAL);
    expect(sorted[0]).toBe("scout");
    expect(sorted[sorted.length - 1]).toBe("artillery");
  });

  it("names every card in the plural", () => {
    for (const id of CARD_IDS) {
      expect(pluralName(id)).toMatch(new RegExp(`^${cardDef(id).name}`));
    }
    expect(pluralName("decoy")).toBe("Holo Decoys");
    expect(pluralName("artillery")).toBe("Artillery");
  });
});

describe("preset decks", () => {
  it("are four legal decks with names", () => {
    expect(PRESET_DECKS).toHaveLength(4);
    for (const preset of PRESET_DECKS) {
      expect({
        name: preset.name,
        problems: deckProblems(preset.cards),
      }).toEqual({ name: preset.name, problems: [] });
    }
  });

  it("each lean on their own doctrines", () => {
    expect(PRESET_DECKS.map((p) => p.name)).toEqual([
      "Vanguard",
      "Blitz",
      "Ghost Ops",
      "Long Guns",
    ]);
    expect(PRESET_DECKS.map((p) => doctrinesOf(p.cards))).toEqual([
      ["assault", "shadow"],
      ["assault", "siege"],
      ["assault", "shadow"],
      ["assault", "siege"],
    ]);
  });
});
