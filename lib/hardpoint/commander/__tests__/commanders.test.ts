import { RULES } from "../../battle/cards";
import { deckProblems, doctrinesOf } from "../../deck/rules";
import {
  COMMANDERS,
  COMMANDER_IDS,
  commanderById,
  isCommanderId,
} from "../commanders";

describe("commanders", () => {
  it("are six, easiest first, with the Warlord last", () => {
    expect(COMMANDER_IDS).toEqual([
      "brix",
      "okoro",
      "rook",
      "harrow",
      "varga",
      "kessra",
    ]);
    expect(COMMANDERS.filter((c) => c.isBoss).map((c) => c.id)).toEqual([
      "kessra",
    ]);
  });

  it.each(COMMANDERS.map((c) => [c.id, c]))(
    "%s plays a legal deck of two doctrines",
    (_, commander) => {
      expect(deckProblems(commander.deck)).toEqual([]);
      expect(doctrinesOf(commander.deck)).toHaveLength(2);
    }
  );

  it("all field the same Walker", () => {
    // Difficulty comes from the deck, not extra hull.
    expect(RULES.walkerHull).toBe(20);
    expect(COMMANDERS.some((c) => "walker" in c)).toBe(false);
  });

  it("looks commanders up by id", () => {
    expect(commanderById("okoro").name).toBe("Captain Okoro");
    expect(isCommanderId("kessra")).toBe(true);
    expect(isCommanderId("skirmish")).toBe(false);
    expect(() => commanderById("nobody" as "brix")).toThrow();
  });
});
