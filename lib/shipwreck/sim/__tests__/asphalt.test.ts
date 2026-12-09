import { crushOpenings } from "../../ram/openings";
import {
  ASPHALT_BULB_TIP_X,
  NO_WRECK_IDS,
  SHIP_IDS,
  SHIPS,
  WRECK_IDS,
  asphalt,
  defaultWreckOf,
  getShip,
  heritage,
} from "../../ships";
import type { ShipSpec } from "../../ships/types";
import { buildHull, hullSlice } from "../geometry";
import {
  R_CHT,
  R_MX,
  R_MZ,
  R_SIZE,
  R_VOL,
  integrateSlice,
} from "../hydrostatics";
import { simulate } from "../run";

/**
 * The Atlantic Asphalt's data and her own crushed bow (the American
 * Heritage spec's R6, R7): a sims-lane test (jest.sims.js).
 *
 * Her crushed bow (R7): the ram model's crush of her bow against the
 * pinned riverboat (`heritage.rammer.crushM`, 8.3 m: her stem stops at
 * the riverboat's centreline, the wharf and the riverboat's far side
 * taking the rest of the blow) opens her fore peak alone, its collision
 * bulkhead 15 m aft of her bulb's tip holding. In the river's channel
 * (25 m, where she was when she fell off) she takes about 380 t, 2% of
 * her weight, and floats steady, 0.35° by the head, upright.
 */

function upright() {
  const hull = buildHull(asphalt);
  const slice = hullSlice(hull, hull.xMin, hull.xMax);
  const out = new Float64Array(R_SIZE);
  integrateSlice(slice, 0, 0, 1, -asphalt.draught, out);
  const v = out[R_VOL];
  return {
    tonnes: (v * asphalt.waterDensity!) / 1000,
    cb: v / (asphalt.lbp * asphalt.beam * asphalt.draught),
    km: (out[R_MZ] + out[R_CHT]) / v,
    lcb: out[R_MX] / v,
  };
}

describe("the Atlantic Asphalt's data", () => {
  it("is in the registry after the American Heritage, with no wreck of her own", () => {
    expect(getShip("asphalt")).toBe(asphalt);
    expect(SHIPS.asphalt).toBe(asphalt);
    expect(SHIP_IDS.indexOf("asphalt")).toBe(SHIP_IDS.indexOf("heritage") + 1);
    expect(asphalt.noWreck).toEqual({ story: "heritage" });
    expect(NO_WRECK_IDS).toContain("asphalt");
    expect(WRECK_IDS).not.toContain("asphalt");
    expect(defaultWreckOf("asphalt")).toBe("heritage");
    expect(asphalt.serviceSpeedKn).toBe(13);
  });

  it("has her length, breadth, depth and ballast draught", () => {
    expect(asphalt.lbp).toBe(152);
    expect(asphalt.beam).toBe(23.5);
    expect(asphalt.depth).toBe(13.2);
    expect(asphalt.draught).toBe(6.9);
    // 160 m overall, transom to the bulb's tip [VF].
    const xs = asphalt.stations.map((s) => s.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(160, 0);
    expect(Math.max(...xs)).toBeCloseTo(ASPHALT_BULB_TIP_X, 0);
  });

  it("displaces about 20,000 t at 6.9 m in fresh water, GM 3–5 m", () => {
    expect(asphalt.waterDensity).toBe(heritage.waterDensity);
    const now = upright();
    expect(
      Math.abs(now.tonnes - asphalt.displacementT) / asphalt.displacementT
    ).toBeLessThan(0.01);
    expect(now.cb).toBeGreaterThan(0.75);
    expect(now.cb).toBeLessThan(0.85);
    expect(now.km - asphalt.kg).toBeGreaterThan(3);
    expect(now.km - asphalt.kg).toBeLessThan(5);
    expect(Math.abs(now.lcb - asphalt.lcg)).toBeLessThan(0.2);
  });

  it("floats level and dry unharmed", () => {
    const tr = simulate(asphalt, [], { endT: 600 });
    const last = tr.frames[tr.frames.length - 1];
    expect(Math.abs(-last.bodies[0].z - asphalt.draught)).toBeLessThan(0.1);
    expect(Math.abs(last.trimDeg)).toBeLessThan(0.2);
    expect(Math.abs(last.listDeg)).toBeLessThan(0.2);
    expect(last.waterAboardT).toBe(0);
    expect(tr.outcome).toBe("floated");
  });

  it("has her compartments end to end, the fore peak forward", () => {
    const comps = asphalt.compartments.filter(
      (c) => !c.span || c.span.side === "centre"
    );
    expect(comps[0].fromX).toBeCloseTo(asphalt.stations[0].x, 1);
    for (let i = 1; i < comps.length; i += 1)
      expect(comps[i].fromX).toBeCloseTo(comps[i - 1].toX, 6);
    expect(comps[comps.length - 1].id).toBe("fore-peak");
    expect(asphalt.funnels).toHaveLength(1);
  });
});

describe("the Atlantic Asphalt's crushed bow (R7)", () => {
  it("floats in fresh water, down by the head a little", () => {
    // Her own data (not `specFor("asphalt", "heritage")`, whose rammer is
    // the swapped riverboat) in the river's channel, crushed as far as the
    // ram model drove her bow in.
    const base: ShipSpec = {
      ...asphalt,
      story: "heritage",
      seaDepthM: 25,
      seabed: undefined,
    };
    const crushM = heritage.rammer!.crushM!;
    expect(crushM).toBeGreaterThan(0);
    const openings = crushOpenings(base, crushM);
    expect(openings.length).toBeGreaterThan(0);
    const spec = { ...base, realNight: openings, rammer: undefined };
    const tr = simulate(spec, spec.realNight);
    expect(tr.outcome).toBe("floated");
    const last = tr.frames[tr.frames.length - 1];
    expect(last.trimDeg).toBeGreaterThan(0.05);
    expect(last.trimDeg).toBeLessThan(1);
    expect(Math.abs(last.listDeg)).toBeLessThan(1);
    expect(last.waterAboardT).toBeLessThan(600);
    // Her fore peak alone: the collision bulkhead holds.
    expect(new Set(openings.map((o) => o.compartmentId))).toEqual(
      new Set(["fore-peak"])
    );
    expect(tr.events.some((e) => e.kind === "floating-steady")).toBe(true);
  });
});
