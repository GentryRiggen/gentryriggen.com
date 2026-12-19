import { HARDPOINT_VERSION } from "../../version";
import type { BattleRecord } from "../record";
import {
  cellsOver,
  MAX_CELLS_CHARS,
  parseDayStats,
  rollupDay,
} from "../rollup";
import { dedupeRecords, verifyBattles } from "../summary";
import { ALL_CELLS, OTHER_BUILD, totalsOf } from "../totals";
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
