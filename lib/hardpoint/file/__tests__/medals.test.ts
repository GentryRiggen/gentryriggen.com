import { emptySave } from "../../save";
import type { BattleFacts } from "../../service/facts";
import { veteranSave } from "../../testing/saves";
import { NO_DEEDS, parseDeeds, withDeeds } from "../deeds";
import { type ServiceFile, FILE_TOTALS, fileOf } from "../file";
import { MEDALS, MEDAL_IDS, beforeMarks, medalsOf, medalsWon } from "../medals";

const facts = (patch: Partial<BattleFacts>): BattleFacts => ({
  isWin: true,
  mode: "ranked",
  faction: "brass",
  foe: "quiet",
  kills: 0,
  walker: 0,
  orders: 0,
  mechs: 0,
  hull: 7,
  hullMax: 16,
  chain: 0,
  ...patch,
});

/** Everything there is to do, done. */
const everything = (): ServiceFile => {
  const file = fileOf(veteranSave(), 9999);
  const four = (n: number) =>
    ({ brass: n, rattlers: n, quiet: n, overwatch: n }) as ServiceFile["best"];
  return {
    ...file,
    best: four(9),
    marks: four(1),
    ranked: { won: 9999, lost: 0 },
    beaten: Object.keys(veteranSave().vs) as ServiceFile["beaten"],
    decorated: 10,
    specials: Array(FILE_TOTALS.specials).fill("cathedral"),
    looks: FILE_TOTALS.looks,
    puzzles: FILE_TOTALS.puzzles,
    yard: FILE_TOTALS.yard,
    deeds: { thread: 1, untouched: 1, chain: 6 },
  };
};

describe("medals", () => {
  it("gives a new pilot none", () => {
    expect(medalsOf(fileOf(emptySave(), 0))).toEqual([]);
  });

  it("can all be earned", () => {
    expect(medalsOf(everything())).toEqual([...MEDAL_IDS]);
  });

  it("each has its own name", () => {
    const names = MEDAL_IDS.map((id) => MEDALS[id].name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("counts what was done before medals existed", () => {
    const save = veteranSave();
    save.career.ladders.quiet.bestRank = 5;
    save.career.ladders.quiet.record = { won: 25, lost: 90 };
    save.rivals = { brix: { bestChain: 5 } as never };
    expect(medalsOf(fileOf(save, 10))).toEqual([
      "chain5",
      "captain",
      "sergeant",
      "wins25",
      "duels10",
    ]);
  });

  it("says which ones a battle earned", () => {
    const save = veteranSave();
    save.career.ladders.brass.record = { won: 24, lost: 0 };
    const before = fileOf(save, 0);
    save.career.ladders.brass.record = { won: 25, lost: 0 };
    expect(medalsWon(before, fileOf(save, 0))).toEqual(["wins25"]);
  });
});

describe("deeds", () => {
  it("counts wins on one hull and at full hull, and the longest chain", () => {
    let deeds = withDeeds(NO_DEEDS, facts({ hull: 1, chain: 4 }));
    deeds = withDeeds(deeds, facts({ hull: 16, chain: 2 }));
    expect(deeds).toEqual({ thread: 1, untouched: 1, chain: 4 });
  });

  it("gives a loss nothing but its chain", () => {
    expect(
      withDeeds(NO_DEEDS, facts({ isWin: false, hull: 1, chain: 3 }))
    ).toEqual({ thread: 0, untouched: 0, chain: 3 });
  });

  it("reads junk as none", () => {
    expect(parseDeeds(undefined)).toEqual(NO_DEEDS);
    expect(parseDeeds({ thread: -4, untouched: "x", chain: 1e99 })).toEqual({
      thread: 0,
      untouched: 0,
      chain: 9999,
    });
  });
});

it("knows which medals a season's marks won", () => {
  const save = veteranSave();
  save.seasons = {
    ...save.seasons,
    marks: { brass: 1, rattlers: 2, quiet: 0, overwatch: 0 },
  };
  const row = (faction: "brass" | "rattlers" | "quiet", isMarked: boolean) => ({
    faction,
    final: 9,
    next: 6,
    peak: 9,
    warlordWins: 0,
    marks: 1,
    isMarked,
  });
  const won = (rows: ReturnType<typeof row>[]) =>
    medalsWon(
      fileOf(beforeMarks(save, { season: 3, rows }), 0),
      fileOf(save, 0)
    );
  expect(won([row("brass", true), row("quiet", false)])).toEqual(["marks3"]);
  expect(won([row("quiet", false)])).toEqual([]);
});
