import { SHIPS } from "../../ships";
import { bowOf, stemXOf } from "../bow";
import { knots } from "../energy";
import { CRUSH_TOP_M, crushOpenings, ramOpenings } from "../openings";

const { titanic, fitzgerald, lusitania } = SHIPS;

function mid(id: string, spec = titanic): number {
  const c = spec.compartments.find((k) => k.id === id)!;
  return (c.fromX + c.toX) / 2;
}

describe("ramOpenings (R9)", () => {
  it("a tall liner's bow strikes high on a laker, a laker's low on a liner", () => {
    // The Titanic's stem stands 13 m over her water, the Fitzgerald's side
    // 3.6 m over hers: the hole runs up to the laker's deck edge.
    const high = ramOpenings(fitzgerald, bowOf(titanic), {
      hitX: mid("hold2", fitzgerald),
      side: "starboard",
      blow: { speedMs: knots(21), angleDeg: 90 },
      targetSpeedMs: knots(14),
    });
    const top = fitzgerald.sheerZ(mid("hold2", fitzgerald));
    expect(Math.max(...high.openings.map((o) => o.zHigh))).toBeCloseTo(top, 0);
    for (const o of high.openings) {
      expect(o.zHigh).toBeLessThanOrEqual(top + 0.01);
      expect(o.zLow).toBeGreaterThanOrEqual(0);
    }
    // The Fitzgerald's stem stands 4.5 m over her water: on the Titanic
    // the hole stops 4.5 m over the liner's waterline, far under her side's
    // top (19.7 m over her keel).
    const low = ramOpenings(titanic, bowOf(fitzgerald), {
      hitX: mid("br2"),
      side: "starboard",
      blow: { speedMs: knots(14), angleDeg: 90 },
      targetSpeedMs: knots(16),
    });
    const stemTop = bowOf(fitzgerald).stemTopM;
    expect(low.openings.length).toBeGreaterThan(0);
    for (const o of low.openings) {
      expect(o.zHigh).toBeLessThanOrEqual(titanic.draught + stemTop + 0.3);
      expect(o.zHigh).toBeLessThan(titanic.sheerZ(mid("br2")) - 4);
    }
  });

  it("shares the hole's area among the rooms it crosses, on the struck side", () => {
    // Stopped, the hole is centred on the hit: on the bulkhead between
    // two boiler rooms it opens both.
    for (const side of ["port", "starboard"] as const) {
      const r = ramOpenings(titanic, bowOf(lusitania), {
        hitX: titanic.compartments.find((c) => c.id === "br2")!.toX,
        side,
        blow: { speedMs: knots(25), angleDeg: 90 },
        targetSpeedMs: 0,
      });
      const total = r.openings.reduce((a, o) => a + o.areaM2, 0);
      expect(total).toBeCloseTo(r.damage.hole.areaM2, 1);
      const ids = r.openings.map((o) => o.compartmentId);
      expect(ids).toEqual(expect.arrayContaining(["br2", "br3"]));
      // Each room's hole is split at her waterline (the sim samples an
      // opening at a few heights): the part under it is its own opening.
      for (const o of r.openings)
        expect(
          o.zHigh <= titanic.draught + 1e-9 || o.zLow >= titanic.draught - 1e-9
        ).toBe(true);
      expect(
        r.openings.reduce(
          (a, o) => a + (o.zHigh <= titanic.draught + 1e-9 ? o.areaM2 : 0),
          0
        )
      ).toBeCloseTo(r.damage.hole.underwaterM2, 1);
      for (const o of r.openings) {
        expect(o.side).toBe(side);
        const c = titanic.compartments.find((k) => k.id === o.compartmentId)!;
        expect(o.x).toBeGreaterThanOrEqual(c.fromX);
        expect(o.x).toBeLessThanOrEqual(c.toX);
      }
    }
  });

  it("opens the room inside a wing only when the bow goes past its inner wall", () => {
    // The Fitzgerald's ballast tanks: 4 m wings beside her holds.
    const x = mid("hold2", fitzgerald);
    let shallow = 0;
    let deep = 0;
    for (const kn of [3, 4, 5, 6, 8, 10, 14]) {
      const r = ramOpenings(fitzgerald, bowOf(SHIPS.carpathia), {
        hitX: x,
        side: "starboard",
        blow: { speedMs: knots(kn), angleDeg: 90 },
        targetSpeedMs: 0,
      });
      if (!r.damage.holed) continue;
      const ids = r.openings.map((o) => o.compartmentId);
      expect(ids).toContain("tank2-s");
      expect(ids).not.toContain("tank2-p");
      const wall = fitzgerald.beam / 2 - 7.43;
      const inner = ids.includes("hold2");
      expect(inner).toBe(r.damage.penetrationM > wall + 0.05);
      if (inner) deep += 1;
      else shallow += 1;
    }
    expect(shallow).toBeGreaterThan(0);
    expect(deep).toBeGreaterThan(0);
  });

  it("opens nothing for a dent", () => {
    const r = ramOpenings(titanic, bowOf(fitzgerald), {
      hitX: 0,
      side: "starboard",
      blow: { speedMs: knots(1), angleDeg: 90 },
      targetSpeedMs: 0,
    });
    expect(r.damage.holed).toBe(false);
    expect(r.openings).toEqual([]);
  });

  it("tears aft when she steams past the bow, not when she is stopped", () => {
    const at = (targetKn: number) =>
      ramOpenings(titanic, bowOf(fitzgerald), {
        hitX: mid("br3"),
        side: "starboard",
        blow: { speedMs: knots(14), angleDeg: 90 },
        targetSpeedMs: knots(targetKn),
      });
    const steaming = at(16);
    const stopped = at(0);
    expect(steaming.damage.tearM).toBeGreaterThan(5);
    expect(steaming.damage.tearDir).toBe(-1);
    expect(stopped.damage.tearM).toBeCloseTo(0, 6);
    const aftmost = (o: { x: number }[]) => Math.min(...o.map((k) => k.x));
    expect(aftmost(steaming.openings)).toBeLessThanOrEqual(
      aftmost(stopped.openings)
    );
  });
});

describe("crushOpenings (R10)", () => {
  it("opens her fore peak alone while her collision bulkhead holds", () => {
    const stem = stemXOf(titanic);
    const peak = titanic.compartments.find((c) => c.id === "fore-peak")!;
    const short = crushOpenings(titanic, stem - peak.fromX - 1);
    expect(new Set(short.map((o) => o.compartmentId))).toEqual(
      new Set(["fore-peak"])
    );
    const long = crushOpenings(titanic, stem - peak.fromX + 3);
    expect(new Set(long.map((o) => o.compartmentId))).toEqual(
      new Set(["fore-peak", "hold1"])
    );
  });

  it("is open from her bottom to 2 m over her waterline, half on each side", () => {
    const ops = crushOpenings(fitzgerald, 6);
    expect(ops.length).toBe(2);
    expect(ops.map((o) => o.side).sort()).toEqual(["port", "starboard"]);
    for (const o of ops) {
      expect(o.zHigh).toBeCloseTo(fitzgerald.draught + CRUSH_TOP_M, 6);
      expect(o.zLow).toBeLessThan(1);
      expect(o.areaM2).toBeGreaterThan(5);
    }
    expect(crushOpenings(fitzgerald, 0)).toEqual([]);
  });

  it("opens nothing under a raked bow crushed only above her water", () => {
    // The Concordia's flared bow leads her waterline by about 20 m.
    expect(crushOpenings(SHIPS.concordia, 5)).toEqual([]);
  });
});
