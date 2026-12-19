import { HARDPOINT_VERSION } from "../../version";
import type { BattleRecord } from "../record";
import {
  MAX_CELLS_CHARS,
  OTHER_BUILD,
  parseDayStats,
  rollupCells,
  statsDoc,
  totalsOver,
} from "../rollup";
import { verifyBattles } from "../summary";
import { totalsOf } from "../totals";
import { playedRecord } from "./fixtures";

const a = playedRecord({ seed: 3, you: "brass", commander: "rook" });
const mine = playedRecord({
  seed: 4,
  you: "quiet",
  commander: "okoro",
  context: { owner: true, build: "0.81.1" },
});
const meta = {
  records: 2,
  skipped: 0,
  capped: false,
  ranAt: 1_766_000_000_000,
  by: HARDPOINT_VERSION,
};

describe("a day's roll-up", () => {
  it("splits by build and whose browser, and adds back up to the whole", () => {
    const cells = rollupCells([a, mine]);
    expect(cells.map((c) => [c.build, c.owner])).toEqual(
      [
        [a.build, false],
        ["0.81.1", true],
      ].sort((x, y) => String(x[0]).localeCompare(String(y[0])))
    );
    const day = parseDayStats(statsDoc("2026-12-19", cells, meta));
    expect(day).not.toBeNull();
    const whole = totalsOf(verifyBattles([a, mine]));
    expect(totalsOver([day!], { build: "all", who: "all" })).toEqual(whole);
    expect(totalsOver([day!], { build: "0.81.1", who: "all" }).games).toBe(1);
    expect(totalsOver([day!], { build: "all", who: "others" }).games).toBe(1);
  });

  it("keeps only the busiest builds apart: forged labels can't grow the doc", () => {
    const forged: BattleRecord[] = Array.from({ length: 30 }, (_, i) => ({
      ...a,
      build: `9.9.${i}`,
    }));
    const cells = rollupCells([...forged, a, a], 3);
    expect(new Set(cells.map((c) => c.build)).size).toBe(4);
    expect(cells.some((c) => c.build === OTHER_BUILD)).toBe(true);
    expect(cells.find((c) => c.build === a.build)?.totals.games).toBe(2);
    expect(cells.reduce((sum, c) => sum + c.totals.games, 0)).toBe(32);
    expect(parseDayStats(statsDoc("2026-12-19", cells, meta))).not.toBeNull();
  });

  it("refuses to write a doc too big for Firestore", () => {
    const cells = rollupCells([a]);
    const huge = Array.from({ length: 2000 }, () => cells[0]);
    expect(() => statsDoc("2026-12-19", huge, meta)).toThrow(/too big/);
    expect(MAX_CELLS_CHARS).toBeLessThan(1_048_487);
  });

  it("reads back only what the job writes", () => {
    const good = statsDoc("2026-12-19", rollupCells([a]), meta);
    expect(parseDayStats(good)?.day).toBe("2026-12-19");
    const bad: Record<string, unknown>[] = [
      { ...good, v: 2 },
      { ...good, day: "yesterday" },
      { ...good, cells: "{" },
      {
        ...good,
        cells: JSON.stringify([{ build: "x", owner: false, totals: {} }]),
      },
      { ...good, records: -1 },
      { ...good, by: "<b>" },
    ];
    for (const doc of bad) expect(parseDayStats(doc)).toBeNull();
  });
});
