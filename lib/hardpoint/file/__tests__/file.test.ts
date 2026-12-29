import { emptySave } from "../../save";
import { veteranSave } from "../../testing/saves";
import { FILE_TOTALS, fileOf } from "../file";

describe("fileOf", () => {
  it("reads a new save as nothing done", () => {
    const file = fileOf(emptySave(), 0);
    expect(Object.values(file.best)).toEqual([-1, -1, -1, -1]);
    expect(file).toMatchObject({
      ranked: { won: 0, lost: 0 },
      duels: 0,
      beaten: [],
      cards: [],
      decorated: 0,
      specials: [],
      looks: 0,
      puzzles: 0,
      yard: 0,
    });
  });

  it("adds up a career", () => {
    const save = veteranSave();
    save.career.ladders.brass = {
      ...save.career.ladders.brass,
      rank: 2,
      bestRank: 7,
      record: { won: 30, lost: 12 },
    };
    save.career.ladders.quiet.record = { won: 5, lost: 1 };
    save.vs.brix = { won: 1, lost: 4 };
    save.vs.rook = { won: 0, lost: 2 };
    save.trees.brass.owned = ["cathedral", "brass-paint-ivory"];
    save.prestige.brass.owned = ["brass-prestige-laurel"];
    save.service = {
      brawler: { p: 100, k: 60 },
      militia: { p: 9, k: 0 },
      flare: { p: 2, k: 0 },
      mortar: { p: 5, k: 4 },
    };
    const file = fileOf(save, 8);
    // The best rank, not where a season left it.
    expect(file.best.brass).toBe(7);
    expect(file.ranked).toEqual({ won: 35, lost: 13 });
    expect(file.beaten).toEqual(["brix"]);
    expect(file.specials).toEqual(["cathedral"]);
    expect(file.looks).toBe(2);
    expect(file.decorated).toBe(1);
    expect(file.duels).toBe(8);
    expect(file.cards.map((c) => c.id)).toEqual([
      "brawler",
      "militia",
      "mortar",
    ]);
  });

  it("never holds more than there is to have", () => {
    const save = veteranSave();
    save.draft = { ...save.draft, best: 99 };
    expect(fileOf(save, 0).yard).toBe(FILE_TOTALS.yard);
  });
});
