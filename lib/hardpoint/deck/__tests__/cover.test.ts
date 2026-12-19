import { costOf } from "../../battle/cards";
import type { CardId } from "../../battle/types";
import { newCareer } from "../../ranked/career";
import { choiceOf } from "../choices";
import { coverOf, defaultCover, withCover } from "../cover";
import { STARTER_BY_FACTION } from "../presets";

describe("a deck's cover (0.82.0)", () => {
  it("is the most expensive card when none is picked", () => {
    const cards: CardId[] = ["militia", "brawler", "scout", "militia"];
    expect(defaultCover(cards)).toBe("brawler");
    expect(costOf("brawler")).toBeGreaterThan(costOf("scout"));
  });

  it("breaks a tie by the catalog, whatever the deck's order", () => {
    const tie: CardId[] = ["shade", "lancer", "brawler"];
    expect(tie.every((id) => costOf(id) === costOf("lancer"))).toBe(true);
    const first = defaultCover(tie);
    expect(defaultCover([...tie].reverse())).toBe(first);
    expect(defaultCover(["brawler", "shade", "lancer"])).toBe(first);
  });

  it("puts a mech before an order of the same cost", () => {
    // Militia (a mech) and Flare (an order) both cost 1.
    expect(costOf("militia")).toBe(costOf("flare"));
    expect(defaultCover(["flare", "militia"])).toBe("militia");
  });

  it("is nothing for an empty deck", () => {
    expect(defaultCover([])).toBeNull();
    expect(coverOf([], "brawler")).toBeNull();
  });

  it("keeps a pick only while the card is in the deck", () => {
    const cards: CardId[] = ["militia", "brawler", "scout"];
    expect(coverOf(cards, "scout")).toBe("scout");
    expect(coverOf(cards, "shade")).toBe("brawler");
    expect(coverOf(cards, null)).toBe("brawler");
  });

  it("stores a pick only while the card is in the deck, else no key", () => {
    const slot = { cards: ["militia", "scout"] as CardId[] };
    expect(withCover(slot, "scout")).toEqual({ ...slot, cover: "scout" });
    const gone = withCover({ ...slot, cover: "scout" as CardId }, "shade");
    expect("cover" in gone).toBe(false);
    expect(
      "cover" in withCover({ ...slot, cover: "scout" as CardId }, null)
    ).toBe(false);
  });

  it("gives every starter and slot a cover in the deck choices", () => {
    const career = {
      ...newCareer(),
      first: "brass" as const,
      unlocked: ["brass" as const],
    };
    const starter = choiceOf([], career, "brass")!;
    expect(starter.cover).toBe(defaultCover(STARTER_BY_FACTION.brass.cards));
    expect(STARTER_BY_FACTION.brass.cards).toContain(starter.cover);
  });
});
