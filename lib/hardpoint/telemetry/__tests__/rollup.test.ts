import { CARD_IDS } from "../../battle/cards";
import { FACTION_IDS } from "../../battle/factions";
import { HARDPOINT_VERSION } from "../../version";
import { type BattleRecord, RECORD_COMMANDERS, RECORD_MODES } from "../record";
import {
  cellsOver,
  fitCells,
  MAX_BUILDS,
  MAX_CELLS,
  MAX_CELLS_CHARS,
  parseDayStats,
  rollupDay,
} from "../rollup";
import { dedupeRecords, verifyBattles } from "../summary";
import {
  ALL_CELLS,
  cellsOf,
  CARD_COUNTS,
  emptyTotals,
  FOE_CARD_COUNTS,
  FOLDED,
  foldRows,
  LENGTH_COUNTS,
  LONGEST,
  type StatsCell,
  OTHER_BUILD,
  parseCell,
  summarizeCells,
  totalsOf,
} from "../totals";
import { playedRecord } from "./fixtures";

const a = playedRecord({ seed: 3, you: "brass", commander: "rook" });
const mine = playedRecord({
  seed: 4,
  you: "quiet",
  commander: "okoro",
  context: { owner: true, build: "0.81.1" },
});
const meta = { records: 2, skipped: 0, capped: false, by: HARDPOINT_VERSION };

describe("a day's roll-up", () => {
  it("stores cells that read back and add up to the whole", () => {
    const { doc, totals } = rollupDay("2026-12-19", [a, mine], meta);
    const day = parseDayStats(doc);
    expect(day).not.toBeNull();
    expect(totals).toEqual(totalsOf(verifyBattles([a, mine])));
    expect(cellsOver([day!], ALL_CELLS).length).toBe(2);
    expect(cellsOver([day!], { ...ALL_CELLS, who: "owner" })).toEqual([
      expect.objectContaining({ build: "0.81.1", you: "quiet" }),
    ]);
  });

  it("counts each battle once, however many times it was sent", () => {
    const copies: BattleRecord[] = Array.from({ length: 50 }, (_, i) => ({
      ...a,
      // Relabelled copies of one real battle are still one battle.
      commander: i % 2 ? "kessra" : "rook",
      build: `0.8${i % 3}.0`,
    }));
    expect(dedupeRecords(copies).duplicates).toBe(49);
    const { doc, totals } = rollupDay("2026-12-19", copies, meta);
    expect(totals.verified).toBe(1);
    expect(doc.duplicates).toBe(49);
  });

  it("stops replaying at the deadline and says the day is capped", () => {
    let clock = 0;
    const { doc, totals } = rollupDay("2026-12-19", [a, mine], meta, {
      deadline: 0,
      now: () => clock++,
    });
    expect(doc.capped).toBe(true);
    expect(totals.budget).toBeGreaterThan(0);
  });

  it("keeps fewer builds apart rather than write a doc too big", () => {
    const many: BattleRecord[] = Array.from({ length: 30 }, (_, i) =>
      playedRecord({ seed: 100 + i, context: { build: `0.${i}.0` } })
    );
    const { doc, builds } = rollupDay("2026-12-19", many, meta);
    expect(builds).toBe(13);
    expect(doc.cells.length).toBeLessThan(MAX_CELLS_CHARS);
    const day = parseDayStats(doc)!;
    expect(day.cells.some((c) => c.build === OTHER_BUILD)).toBe(true);
    expect(
      cellsOver([day], ALL_CELLS).reduce((n, c) => n + c.totals.verified, 0)
    ).toBe(30);
  });

  it("reads back only what the job writes", () => {
    const { doc } = rollupDay("2026-12-19", [a], meta);
    expect(parseDayStats(doc)?.ranAt).toBe(doc.ranAt);
    const bad: Record<string, unknown>[] = [
      { ...doc, v: 2 },
      { ...doc, day: "yesterday" },
      { ...doc, cells: "{" },
      { ...doc, cells: JSON.stringify([{ build: "x" }]) },
      { ...doc, records: -1 },
      { ...doc, duplicates: undefined },
      { ...doc, by: "<b>" },
    ];
    for (const d of bad) expect(parseDayStats(d)).toBeNull();
  });
});

describe("the Scrapyard in a day's doc", () => {
  it("has cells of its own, and reads back", () => {
    const drafted = { ...mine, mode: "draft" as const, rank: 0 };
    const { doc } = rollupDay("2026-12-24", [a, drafted], meta);
    const day = parseDayStats(doc)!;
    expect(day.cells).toHaveLength(2);
    expect(cellsOver([day], ALL_CELLS)).toHaveLength(1);
    const yard = cellsOver([day], { ...ALL_CELLS, mode: "draft" });
    expect(yard[0].totals.battles[0].deck).toBe("drafted");
  });

  it("a day with a cell of every kind still reads back", () => {
    const { doc } = rollupDay("2026-12-24", [a], meta);
    const builds = [...Array(MAX_BUILDS).keys()].map((i) => `0.${i}.0`);
    const cells = [...builds, OTHER_BUILD].flatMap((build) =>
      [true, false].flatMap((owner) =>
        RECORD_MODES.flatMap((mode) =>
          FACTION_IDS.map((you) => ({
            build,
            owner,
            mode,
            you,
            totals: emptyTotals(),
          }))
        )
      )
    );
    const day = parseDayStats({ ...doc, cells: JSON.stringify(cells) });
    expect(day?.cells).toHaveLength(MAX_CELLS);
  });

  it("a doc from before it (0.95 and older) reads as it was", () => {
    const { doc } = rollupDay("2026-12-19", [a, mine], meta);
    expect(doc.cells).not.toMatch(/draft/);
    expect(doc.v).toBe(1);
    expect(parseDayStats(doc)?.cells.length).toBeGreaterThan(0);
  });
});

describe("folding rows when forged labels spread a day thin", () => {
  it("keeps the busiest rows, adds the rest into one, and still reads back", () => {
    const cells = cellsOf(
      verifyBattles(
        Array.from({ length: 6 }, (_, i) => ({
          ...a,
          rank: i,
          mode: "ranked" as const,
        }))
      )
    );
    // Copies of one battle with different ranks: dedupe isn't involved here.
    const folded = foldRows(cells, 3);
    const rows = folded[0].totals.battles;
    expect(rows).toHaveLength(3);
    expect(rows.filter((r) => r.commander === FOLDED)).toHaveLength(1);
    expect(rows.reduce((n, r) => n + r.games, 0)).toBe(6);
    const parsed = parseCell(JSON.parse(JSON.stringify(folded[0])), () => true);
    expect(parsed).toEqual(folded[0]);
    const s = summarizeCells(folded);
    expect(s.byPairing.find((r) => r.key === FOLDED)?.games).toBe(4);
    expect(s.verified).toBe(6);
  });

  it("never keeps a build apart that has no verified battle", () => {
    const forged: BattleRecord = {
      ...a,
      build: "9.9.9",
      winner: a.winner === "you" ? "foe" : "you",
    };
    const cells = cellsOf(verifyBattles([forged, a]));
    expect(cells.map((c) => c.build).sort()).toEqual(
      [OTHER_BUILD, a.build].sort()
    );
  });
});

describe("the worst a forger can do to a day's size", () => {
  const big = 1e9;
  const counts = <K extends string>(keys: readonly K[]) =>
    Object.fromEntries(keys.map((k) => [k, big])) as Record<K, number>;
  /** Every cell there can be, every card and length, many rows each. */
  function worst(builds: number): StatsCell[] {
    const t = emptyTotals();
    for (const card of CARD_IDS) {
      t.cards[card] = counts(CARD_COUNTS);
      t.foeCards[card] = counts(FOE_CARD_COUNTS);
    }
    for (let r = 1; r <= LONGEST; r += 1) t.lengths[r] = counts(LENGTH_COUNTS);
    t.battles = RECORD_COMMANDERS.flatMap((commander) =>
      [-1, 0, 5, 9].map((rank) => ({
        ...cellsOf(verifyBattles([a]))[0].totals.battles[0],
        commander,
        rank,
        games: big,
      }))
    );
    const cells: StatsCell[] = [];
    for (let b = 0; b <= builds; b += 1) {
      for (const owner of [false, true]) {
        for (const mode of RECORD_MODES) {
          for (const you of FACTION_IDS) {
            cells.push({
              build: b === builds ? OTHER_BUILD : `0.${b}.0`,
              owner,
              mode,
              you,
              totals: t,
            });
          }
        }
      }
    }
    return cells;
  }

  it("still fits, dropping the card tables last", () => {
    const fit = fitCells(worst);
    expect(fit).not.toBeNull();
    expect(fit!.trimmed).toBe(true);
    expect(fit!.json.length).toBeLessThan(MAX_CELLS_CHARS / 2);
  });

  it("caps battle lengths", () => {
    const long = totalsOf(verifyBattles([a]));
    expect(Object.keys(long.lengths).every((k) => Number(k) <= LONGEST)).toBe(
      true
    );
  });
});
