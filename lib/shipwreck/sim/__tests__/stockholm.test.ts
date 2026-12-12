import { bowOf } from "../../ram/bow";
import { crushOpenings, ramOpenings } from "../../ram/openings";
import {
  DORIA_HIT_X,
  DORIA_HOLE_M2,
  NO_WRECK_IDS,
  SHIP_IDS,
  SHIPS,
  STOCKHOLM_BH,
  WRECK_IDS,
  defaultWreckOf,
  doria,
  getShip,
  stockholm,
} from "../../ships";
import { KNOT_MS } from "../constants";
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
import type { ShipSpec } from "../../ships/types";

/**
 * The Stockholm's data, her blow into the Andrea Doria and her own
 * crushed bow (the Doria spec's R2, R3, R7): a sims-lane test
 * (jest.sims.js).
 *
 * The blow, the ram model on the two real specs: her bow 71 m from the
 * Doria's stem, starboard, 56°, 18.5 knots, the Doria making 21.8. It
 * crushes her own bow 12.9 m; the hole it gives is 227 m², 49 m² of it
 * under the water, 27 m long and 4.2–18.2 m over the Doria's keel,
 * dragged aft by the Doria's way into her generator and boiler rooms
 * (with the Doria stopped: 167 m², 54 m² under water, into her tanks).
 * The measured V is 123 m², about 24 m² of it under the water, 15 m
 * wide at the top: the model is checked against it, not fitted (R3; ram
 * README, "The Doria's top and bottom widths").
 *
 * Her crushed bow in the Doria's water: only her fore peak floods (the
 * model's 12.9 m stops short of her collision bulkhead, 15 m behind her
 * stem head), about 50 t, and she floats down by the head 0.3 m (her
 * trim; history: 3 ft 7 in, about 1.1 m, and 4° to starboard, with her
 * bow crushed back about 75 ft [ADo]).
 */

function upright() {
  const hull = buildHull(stockholm);
  const slice = hullSlice(hull, hull.xMin, hull.xMax);
  const out = new Float64Array(R_SIZE);
  integrateSlice(slice, 0, 0, 1, -stockholm.draught, out);
  const v = out[R_VOL];
  return {
    tonnes: (v * 1025) / 1000,
    cb: v / (stockholm.lbp * stockholm.beam * stockholm.draught),
    km: (out[R_MZ] + out[R_CHT]) / v,
    lcb: out[R_MX] / v,
  };
}

/** The real blow on the two real specs. */
function realBlow(targetKn = 21.8) {
  return ramOpenings(doria, bowOf(stockholm), {
    hitX: DORIA_HIT_X,
    side: "starboard",
    blow: { speedMs: 18.5 * KNOT_MS, angleDeg: 56 },
    targetSpeedMs: targetKn * KNOT_MS,
  });
}

describe("the Stockholm's data (R7)", () => {
  it("is in the registry after the Doria, with no wreck of her own", () => {
    expect(getShip("stockholm")).toBe(stockholm);
    expect(SHIPS.stockholm).toBe(stockholm);
    expect(SHIP_IDS.indexOf("stockholm")).toBe(SHIP_IDS.indexOf("doria") + 1);
    expect(stockholm.noWreck).toEqual({ story: "doria" });
    expect(NO_WRECK_IDS).toContain("stockholm");
    expect(WRECK_IDS).not.toContain("stockholm");
    expect(defaultWreckOf("stockholm")).toBe("doria");
    expect(stockholm.serviceSpeedKn).toBe(17);
  });

  it("has her length, breadth and draught", () => {
    expect(stockholm.loa).toBeCloseTo(160, 0);
    expect(stockholm.beam).toBeCloseTo(21, 0);
    expect(stockholm.draught).toBe(7.9);
  });

  it("displaces what her hull gives at 7.9 m, GM about a metre", () => {
    const now = upright();
    expect(
      Math.abs(now.tonnes - stockholm.displacementT) / stockholm.displacementT
    ).toBeLessThan(0.01);
    expect(now.cb).toBeGreaterThan(0.55);
    expect(now.cb).toBeLessThan(0.65);
    expect(now.km - stockholm.kg).toBeCloseTo(1.0, 1);
    expect(Math.abs(now.lcb - stockholm.lcg)).toBeLessThan(0.2);
  });

  it("floats level and dry unharmed", () => {
    const tr = simulate(stockholm, [], { endT: 600 });
    const last = tr.frames[tr.frames.length - 1];
    expect(Math.abs(-last.bodies[0].z - stockholm.draught)).toBeLessThan(0.1);
    expect(Math.abs(last.trimDeg)).toBeLessThan(0.2);
    expect(Math.abs(last.listDeg)).toBeLessThan(0.2);
    expect(last.waterAboardT).toBe(0);
    expect(tr.outcome).toBe("floated");
  });

  it("has her spaces end to end, the collision bulkhead 15 m behind her stem", () => {
    const comps = stockholm.compartments;
    for (let i = 1; i < comps.length; i += 1)
      expect(comps[i].fromX).toBeCloseTo(comps[i - 1].toX, 6);
    expect(bowOf(stockholm).stemX - STOCKHOLM_BH[1]).toBeCloseTo(15, 0);
    expect(comps[comps.length - 1].kind).toBe("peak");
  });
});

describe("the Stockholm's blow into the Doria (R2, R3)", () => {
  it("pins her bow's tip, crush and approach to the ram model's (±10%)", () => {
    const { damage } = realBlow();
    const r = doria.rammer!;
    expect(damage.holed).toBe(true);
    expect(r.bowXM).toBeCloseTo(bowOf(stockholm).stemX, 1);
    expect(Math.abs(r.crushM! / damage.reachM - 1)).toBeLessThan(0.1);
    expect(Math.abs(r.approachM! / damage.approachM - 1)).toBeLessThan(0.1);
  });

  it("is checked against the measured V, not fitted to it", () => {
    const { damage } = realBlow();
    // Bigger than the V (123 m²) and about twice its share under water.
    expect(damage.hole.areaM2).toBeGreaterThan(DORIA_HOLE_M2);
    expect(damage.hole.areaM2).toBeLessThan(2.5 * DORIA_HOLE_M2);
    expect(damage.hole.underwaterM2).toBeGreaterThan(30);
    expect(damage.hole.underwaterM2).toBeLessThan(70);
    // Her own way drags the tear aft along her side.
    const stopped = realBlow(0).damage;
    expect(damage.hole.toM).toBeLessThan(stopped.hole.toM);
  });
});

describe("the Stockholm's crushed bow (R7)", () => {
  it("floats in the Doria's water, down by the head a little", () => {
    const base: ShipSpec = {
      ...stockholm,
      story: "doria",
      seaDepthM: doria.seaDepthM,
    };
    const crushM = doria.rammer!.crushM!;
    const openings = crushOpenings(base, crushM);
    expect(openings.length).toBeGreaterThan(0);
    for (const o of openings) expect(o.compartmentId).toBe("fore-peak");
    const spec = { ...base, realNight: openings, rammer: undefined };
    const tr = simulate(spec, spec.realNight);
    expect(tr.outcome).toBe("floated");
    const last = tr.frames[tr.frames.length - 1];
    expect(last.trimDeg).toBeGreaterThan(0.05);
    expect(last.trimDeg).toBeLessThan(1);
    expect(Math.abs(last.listDeg)).toBeLessThan(1);
    expect(last.waterAboardT).toBeLessThan(300);
  });
});
