import { SHIP_IDS, WRECK_IDS, getShip, specFor } from "@/lib/shipwreck/ships";
import type { ShipId, ShipSpec, WreckId } from "@/lib/shipwreck/ships/types";
import { hullOpenings } from "@/lib/shipwreck/ships/types";
import {
  anyOverSea,
  MERGE_M,
  PIECE_M,
  damageKindOf,
  hullDamageOf,
  showsHullDamage,
  shownDamageCount,
} from "../hullDamageMarks";

const GIANTS: readonly ShipId[] = ["icon", "legend", "wonder"];
const runOpenings = (spec: ShipSpec) => hullOpenings(spec.realNight);

describe("showsHullDamage", () => {
  it("is exactly the three giants with no wreck of their own", () => {
    const shown = SHIP_IDS.filter((id) => showsHullDamage(getShip(id)));
    expect(shown).toEqual(GIANTS);
  });
});

describe("hullDamageOf: a giant's marks come from her run's openings", () => {
  it("draws each opening on its own side, where it is along her", () => {
    for (const g of GIANTS)
      for (const w of WRECK_IDS) {
        const spec = specFor(g, w);
        const openings = runOpenings(spec);
        const marks = hullDamageOf(spec, openings);
        if (damageKindOf(spec.cause) === null) {
          expect(marks).toEqual([]);
          continue;
        }
        // Every opening in a room or box of hers is drawn (merged ones in
        // one mark): some mark at its side and x.
        for (const o of openings) {
          const near = marks.find(
            (m) =>
              m.side === o.side &&
              Math.abs(m.x - o.x) <= m.lengthM / 2 + MERGE_M
          );
          expect(near).toBeDefined();
        }
        for (const m of marks) {
          // Port is + y, starboard − y, and on her side (not inside her).
          expect(m.pieces.length).toBeGreaterThan(0);
          for (const p of m.pieces) {
            expect(Math.sign(p.y)).toBe(m.side === "port" ? 1 : -1);
            expect(Math.abs(p.y)).toBeGreaterThan(1);
            expect(p.z).toBeGreaterThan(0);
            // (A box's side is flat: one piece.)
            if (m.box < 0)
              expect(p.lengthM).toBeLessThanOrEqual(PIECE_M + 1e-9);
            expect(Number.isFinite(p.dydx + p.slope)).toBe(true);
          }
        }
      }
  });

  it("sizes the mark by what made it", () => {
    const iceberg = hullDamageOf(
      specFor("icon", "titanic"),
      runOpenings(specFor("icon", "titanic"))
    );
    expect(iceberg.length).toBeGreaterThan(1);
    // One seam: each scrape reaches the next along her side.
    const byX = [...iceberg].sort((a, b) => a.x - b.x);
    for (let i = 1; i < byX.length; i += 1)
      expect(byX[i].x - byX[i].lengthM / 2).toBeLessThanOrEqual(
        byX[i - 1].x + byX[i - 1].lengthM / 2 + 0.01
      );
    for (const m of iceberg) {
      expect(m.kind).toBe("scrape");
      // A long thin scrape.
      expect(m.lengthM / m.heightM).toBeGreaterThanOrEqual(3);
    }
    const mine = hullDamageOf(
      specFor("icon", "britannic"),
      runOpenings(specFor("icon", "britannic"))
    );
    expect(mine.map((m) => m.kind)).toEqual(["hole"]);
    expect(mine[0].lengthM).toBeCloseTo(mine[0].heightM);
    // 12 m²: a hole about 4 m across.
    expect(mine[0].lengthM).toBeGreaterThan(3);
    expect(mine[0].lengthM).toBeLessThan(5);
    const torpedo = hullDamageOf(
      specFor("wonder", "lusitania"),
      runOpenings(specFor("wonder", "lusitania"))
    );
    expect(torpedo.every((m) => m.kind === "hole")).toBe(true);
    const ram = hullDamageOf(
      specFor("wonder", "olympic"),
      runOpenings(specFor("wonder", "olympic"))
    );
    expect(ram.length).toBeGreaterThan(0);
    for (const m of ram) {
      expect(m.kind).toBe("dent");
      expect(m.side).toBe("starboard");
      expect(m.heightM).toBeGreaterThan(2);
      // The rammer's bow crumples her from over the sea: some of the dent
      // stands over her waterline, in bands that follow her side.
      const top = Math.max(...m.pieces.map((p) => p.z + p.heightM / 2));
      expect(top).toBeGreaterThan(specFor("wonder", "olympic").draught + 1);
      expect(new Set(m.pieces.map((p) => p.z)).size).toBeGreaterThan(1);
    }
    const bomb = hullDamageOf(
      specFor("icon", "arizona"),
      runOpenings(specFor("icon", "arizona"))
    );
    expect(bomb.every((m) => m.kind === "hole")).toBe(true);
    expect(
      hullDamageOf(
        specFor("icon", "concordia"),
        runOpenings(specFor("icon", "concordia"))
      ).every((m) => m.kind === "scrape")
    ).toBe(true);
    // The fire opens no hull: her side doors were open.
    expect(
      hullDamageOf(
        specFor("icon", "normandie"),
        runOpenings(specFor("icon", "normandie"))
      )
    ).toEqual([]);
  });

  it("is empty for every other ship, in her own wreck and in any other", () => {
    for (const id of SHIP_IDS) {
      if (GIANTS.includes(id)) continue;
      const stories: (WreckId | null)[] = [null, "titanic", "britannic"];
      for (const w of stories) {
        const spec = specFor(id, w);
        expect(hullDamageOf(spec, runOpenings(spec))).toEqual([]);
      }
    }
  });

  it("shows each mark only from its opening's time", () => {
    const spec = specFor("icon", "arizona");
    const marks = hullDamageOf(spec, runOpenings(spec));
    const times = marks.map((m) => m.t);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    const first = times[0];
    expect(first).toBeGreaterThan(0);
    expect(shownDamageCount(marks, first - 1)).toBe(0);
    expect(shownDamageCount(marks, first)).toBeGreaterThan(0);
    expect(shownDamageCount(marks, 1e9)).toBe(marks.length);
    for (let i = 0; i < marks.length; i += 1)
      expect(shownDamageCount(marks, marks[i].t)).toBeGreaterThan(i);
  });
});

describe("anyOverSea: marks all under the sea need no draw from over it", () => {
  const level = (spec: ShipSpec, sink = 0) => ({
    part: "whole" as const,
    x: 0,
    y: 0,
    z: -spec.draught - sink,
    pitch: 0,
    roll: 0,
    yaw: 0,
  });
  it("is false for the iceberg's scrape, low on her side, true once shown and over", () => {
    const spec = specFor("icon", "titanic");
    const marks = hullDamageOf(spec, runOpenings(spec));
    expect(anyOverSea(marks, marks.length, level(spec))).toBe(false);
    // Lifted 8 m (a pose, not a sim): her scrape's top is over the sea.
    expect(anyOverSea(marks, marks.length, level(spec, -8))).toBe(true);
    expect(anyOverSea(marks, 0, level(spec, -8))).toBe(false);
  });
  it("is true for a ram's dent, which reaches over her waterline", () => {
    const spec = specFor("wonder", "olympic");
    const marks = hullDamageOf(spec, runOpenings(spec));
    expect(anyOverSea(marks, marks.length, level(spec))).toBe(true);
  });
});
