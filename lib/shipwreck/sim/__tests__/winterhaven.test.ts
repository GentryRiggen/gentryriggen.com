import { SHIP_IDS, WRECK_IDS } from "../../ships";
import { leaksPluggedSpec } from "../../ships/leaksPlugged";
import type { ShipSpec } from "../../ships/types";
import {
  WINTERHAVEN_LAKE_DEPTH_M,
  WINTERHAVEN_LEAK_M2,
  WINTERHAVEN_PLUGGED,
  WINTERHAVEN_TIMES,
  winterhaven,
} from "../../ships/winterhaven";
import { buildHull, hullSlice } from "../geometry";
import {
  R_CHT,
  R_MX,
  R_MZ,
  R_SIZE,
  R_VOL,
  integrateSlice,
} from "../hydrostatics";
import {
  simulate,
  whatIfOpenings,
  whatIfRealIds,
  whatIfSpots,
  type SimOptions,
} from "../run";
import type { SimTrack } from "../track";

/**
 * The $1 Yacht's morning (a sims-lane test): a flooded quarry, 2023. Her
 * data (nearly all ours), her real morning by honest physics (four leaks
 * in her stern, nothing scripted), her What ifs, and her numbers' steps:
 * at 22 t she is far smaller than any ship the sim was built for (the sim
 * README, "The $1 Yacht").
 */

function upright(spec: ShipSpec, draught: number) {
  const hull = buildHull(spec);
  const slice = hullSlice(hull, hull.xMin, hull.xMax);
  const out = new Float64Array(R_SIZE);
  integrateSlice(slice, 0, 0, 1, -draught, out);
  const v = out[R_VOL];
  return {
    tonnes: (v * (spec.waterDensity ?? 1025)) / 1000,
    km: (out[R_MZ] + out[R_CHT]) / v,
    lcb: out[R_MX] / v,
  };
}

const at = (tr: SimTrack, kind: string): number | null =>
  tr.events.find((e) => e.kind === kind)?.t ?? null;
const last = (tr: SimTrack) => tr.frames[tr.frames.length - 1];

/** No NaN, never thrown out of the water, never spun. */
function expectTame(tr: SimTrack): void {
  expect(tr.frames.length).toBeGreaterThan(10);
  let before = tr.frames[0];
  for (const f of tr.frames) {
    expect(Number.isFinite(f.waterAboardT)).toBe(true);
    for (const b of f.bodies) {
      for (const v of [b.x, b.y, b.z, b.roll, b.pitch, b.yaw])
        expect(Number.isFinite(v)).toBe(true);
      expect(b.z).toBeLessThan(1);
    }
    const dt = f.t - before.t;
    if (dt > 0) {
      const fall = Math.abs(f.bodies[0].z - before.bodies[0].z);
      expect(fall).toBeLessThan(Math.max(0.5, 6 * dt));
    }
    before = f;
  }
}

function play(
  spec: ShipSpec,
  openings: Parameters<typeof simulate>[1] = spec.realNight,
  options: SimOptions = {}
): SimTrack {
  const tr = simulate(spec, openings, options);
  expectTame(tr);
  return tr;
}

describe("the $1 Yacht's data", () => {
  it("is the newest ship, with her own wreck and the leaky story", () => {
    expect(SHIP_IDS[SHIP_IDS.length - 1]).toBe("winterhaven");
    expect(WRECK_IDS).toContain("winterhaven");
    expect(winterhaven.cause).toBe("leaky");
    expect(winterhaven.year).toBe(2023);
    expect(winterhaven.seaDepthM).toBe(WINTERHAVEN_LAKE_DEPTH_M);
    expect(winterhaven.waterDensity).toBe(998);
    expect(winterhaven.scripted).toEqual([]);
    expect(winterhaven.funnels).toEqual([]);
  });

  it("weighs what her hull displaces at her draught, and floats upright", () => {
    const now = upright(winterhaven, winterhaven.draught);
    const tonnes = winterhaven.displacementT;
    expect(Math.abs(now.tonnes - tonnes) / tonnes).toBeLessThan(0.01);
    // A hair by the stern, where her motors are (ours).
    expect(now.lcb - winterhaven.lcg).toBeGreaterThan(0);
    expect(now.lcb - winterhaven.lcg).toBeLessThan(0.1);
    // A wide, light boat: stiff while she is dry.
    expect(now.km - winterhaven.kg).toBeGreaterThan(0.8);
  });

  it("leaks through four fittings low in her stern, all under water", () => {
    expect(winterhaven.realNight).toHaveLength(4);
    for (const o of winterhaven.realNight) {
      expect(o.compartmentId).toBe("stern");
      expect(o.areaM2).toBe(WINTERHAVEN_LEAK_M2);
      expect(o.zHigh).toBeLessThan(winterhaven.draught);
    }
  });
});

describe("her real morning", () => {
  const tr = play(winterhaven);

  it("sinks in three to four minutes (R3)", () => {
    expect(tr.outcome).toBe("sank");
    expect(tr.sankAtT).toBeGreaterThan(180);
    expect(tr.sankAtT).toBeLessThan(240);
    expect(tr.brokeAtT).toBeNull();
  });

  it("goes by the stern, leaning a little to starboard, never over", () => {
    const afloat = tr.frames.filter((f) => f.t > 5 && f.t < tr.sankAtT!);
    for (const f of afloat) {
      // + is starboard. Only as she stands on end does she swing past
      // upright, a degree or so, and back.
      expect(f.listDeg).toBeGreaterThan(f.trimDeg > -30 ? 0 : -3);
      expect(f.listDeg).toBeLessThan(20);
    }
    const minute = afloat.find((f) => f.t >= 60)!;
    expect(minute.trimDeg).toBeLessThan(-3);
    expect(minute.trimDeg).toBeGreaterThan(-6);
  });

  it("stands on her stern with her bow in the air, then settles upright on the lake floor", () => {
    // Her stern is on the floor well before her bow goes under.
    const touch = at(tr, "stern-lands")!;
    const bow = at(tr, "bow-under")!;
    expect(touch).toBeLessThan(bow - 20);
    expect(Math.min(...tr.frames.map((f) => f.trimDeg))).toBeLessThan(-40);
    const end = last(tr);
    expect(Math.abs(end.trimDeg)).toBeLessThan(2);
    expect(Math.abs(end.listDeg)).toBeLessThan(3);
    expect(end.bodies[0].z).toBeCloseTo(-WINTERHAVEN_LAKE_DEPTH_M, 0);
  });

  it("hardly changes with a finer step, and her leaks' size sets her time", () => {
    const step = (stepS: number) =>
      play({
        ...winterhaven,
        smallCraft: { ...winterhaven.smallCraft!, stepS },
      });
    const fine = step(0.1);
    expect(Math.abs(fine.sankAtT! - tr.sankAtT!)).toBeLessThan(12);
    const leaks = (k: number) =>
      play(
        winterhaven,
        winterhaven.realNight.map((o) => ({ ...o, areaM2: o.areaM2 * k }))
      );
    expect(leaks(1.5).sankAtT).toBeLessThan(tr.sankAtT!);
    expect(leaks(0.7).sankAtT).toBeGreaterThan(tr.sankAtT!);
  });
});

describe("her What ifs (R7)", () => {
  it("offers the back, the middle and the front, the back her real leak", () => {
    expect(whatIfSpots(winterhaven)).toEqual(["stern", "cabin", "bow"]);
    expect(whatIfRealIds(winterhaven)).toEqual(["stern"]);
  });

  it("plugged, she stays dry and drives off across the lake", () => {
    const spec = leaksPluggedSpec(winterhaven);
    expect(leaksPluggedSpec(winterhaven)).toBe(spec);
    const tr = play(spec);
    expect(tr.outcome).toBe("floated");
    expect(last(tr).waterAboardT).toBe(0);
    expect(at(tr, "sheltered")).toBe(WINTERHAVEN_PLUGGED.shelter.t);
    const gone = Math.hypot(last(tr).bodies[0].x, last(tr).bodies[0].y);
    expect(gone).toBeGreaterThan(100);
  });

  it("sinks wherever she leaks: level in the middle, bow first at the front, each slower than her stern", () => {
    const run = (id: string) =>
      play(winterhaven, whatIfOpenings(winterhaven, [id]));
    const stern = run("stern");
    const cabin = run("cabin");
    const bow = run("bow");
    for (const tr of [stern, cabin, bow]) expect(tr.outcome).toBe("sank");
    expect(stern.sankAtT!).toBeLessThan(cabin.sankAtT!);
    expect(cabin.sankAtT!).toBeLessThan(bow.sankAtT!);
    expect(bow.frames.find((f) => f.t >= 60)!.trimDeg).toBeGreaterThan(1);
  });

  it("with no leaks at all sits there until she is tied up", () => {
    const tr = play(winterhaven, []);
    expect(tr.outcome).toBe("floated");
    expect(tr.endT).toBe(WINTERHAVEN_TIMES.ledge);
    expect(last(tr).waterAboardT).toBe(0);
  });
});
