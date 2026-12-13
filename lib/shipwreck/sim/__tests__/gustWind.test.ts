import type { Gust, ShipSpec } from "../../ships/types";
import { AIR_DENSITY, KNOT_MS, RHO } from "../constants";
import {
  simulate,
  windHeel,
  windKnAt,
  withBallast,
  withoutGusts,
} from "../run";
import { sampleTrack } from "../track";
import { compartment, threeShip } from "./testShips";

/**
 * Gusts and heeled sails (`heel.wind.gusts`, `heel.wind.heelPower`; the
 * Vasa, 1.55) on a box ship: the wind's speed in time, the moment's cosⁿ
 * of her heel, the static heel the moment and her stability give, and a
 * ship with neither exactly as before. Also her extra ballast
 * (`withBallast`) and the breeze alone (`withoutGusts`).
 */

const DEG = Math.PI / 180;
const G = 9.81;

// threeShip: 120 m × 20 m × 12 m, draught 5 m, KG 7 m.
const L = 120;
const B = 20;
const T = 5;
const KG = 7;
const MASS = L * B * T * RHO;
const GM = T / 2 + (B * B) / (12 * T) - KG;
const BM = (B * B) / (12 * T);

type Wind = NonNullable<NonNullable<ShipSpec["heel"]>["wind"]>;

const gust = (t: number, kn: number, more: Partial<Gust> = {}): Gust => ({
  t,
  riseS: 6,
  holdS: 14,
  fallS: 8,
  kn,
  ...more,
});

const beam = (more: Partial<Wind> = {}): Wind => ({
  fromDeg: 90,
  kn: 40,
  areaM2: 1200,
  leverM: 10,
  cd: 1.1,
  ...more,
});

/** The wind's moment upright at `kn` on the beam (N·m). */
function moment(w: Wind, kn: number): number {
  const v = kn * KNOT_MS;
  return 0.5 * AIR_DENSITY * w.cd * w.areaM2 * v * v * w.leverM;
}

/**
 * The static heel (deg) where a moment M₀·cosⁿφ meets a box's righting
 * moment Δg·sinφ·(GM + ½BM·tan²φ) (the wall-sided formula), by bisection.
 */
function staticHeel(m0: number, n: number): number {
  let lo = 0;
  let hi = 60 * DEG;
  for (let k = 0; k < 80; k += 1) {
    const phi = (lo + hi) / 2;
    const heel = m0 * Math.pow(Math.cos(phi), n);
    const right =
      MASS * G * Math.sin(phi) * (GM + (BM / 2) * Math.tan(phi) ** 2);
    if (heel > right) lo = phi;
    else hi = phi;
  }
  return lo / DEG;
}

describe("the wind's speed in time (windKnAt)", () => {
  const w = beam({ kn: 8, gusts: [gust(30, 12), gust(90, 16)] });

  it("is the breeze before a gust, at the settle and after it passes", () => {
    expect(windKnAt(w, null)).toBe(8);
    expect(windKnAt(w, 0)).toBe(8);
    expect(windKnAt(w, 30)).toBe(8);
    // Gust 1 ends at 30 + 6 + 14 + 8 = 58.
    expect(windKnAt(w, 58)).toBeCloseTo(8, 9);
    expect(windKnAt(w, 70)).toBe(8);
  });

  it("rises smoothly, holds, and falls smoothly", () => {
    // Halfway up the rise (smoothstep 0.5): halfway between.
    expect(windKnAt(w, 33)).toBeCloseTo(10, 9);
    expect(windKnAt(w, 36)).toBeCloseTo(12, 9);
    expect(windKnAt(w, 45)).toBe(12);
    expect(windKnAt(w, 50)).toBeCloseTo(12, 9);
    expect(windKnAt(w, 54)).toBeCloseTo(10, 9);
    let last = 8;
    for (let t = 30; t <= 36; t += 0.25) {
      const kn = windKnAt(w, t);
      expect(kn).toBeGreaterThanOrEqual(last - 1e-12);
      last = kn;
    }
  });

  it("takes the strongest gust where two overlap", () => {
    const both = beam({ kn: 8, gusts: [gust(0, 12), gust(10, 16)] });
    expect(windKnAt(both, 18)).toBe(16);
    expect(windKnAt(both, 12)).toBe(12);
  });

  it("is the breeze alone without gusts", () => {
    const calm = beam({ kn: 8 });
    for (const t of [null, 0, 45, 1e6]) expect(windKnAt(calm, t)).toBe(8);
  });
});

describe("the moment heeled (heelPower)", () => {
  const base = { ...threeShip(), heel: { wind: beam() } };
  const powered = { ...threeShip(), heel: { wind: beam({ heelPower: 2 }) } };

  it("upright is ½ρCdAV²h, the same with or without a power", () => {
    const want = moment(beam(), 40);
    expect(windHeel(base, 0, 0)).toBeCloseTo(want, 3);
    expect(windHeel(powered, 0, 0)).toBeCloseTo(want, 3);
  });

  it("falls with cosⁿ of her heel, to none past her beam ends", () => {
    const up = windHeel(powered, 0, 0);
    for (const deg of [10, 30, 60, 85])
      expect(windHeel(powered, 0, deg * DEG)).toBeCloseTo(
        up * Math.cos(deg * DEG) ** 2,
        3
      );
    expect(windHeel(powered, 0, 90 * DEG)).toBeCloseTo(0, 6);
    for (const deg of [120, 180, -120])
      expect(windHeel(powered, 0, deg * DEG)).toBe(0);
  });

  it("without a power, her heel does not change it (every other ship)", () => {
    const up = windHeel(base, 0, 0);
    for (const deg of [10, 45, 90, 180])
      expect(windHeel(base, 0, deg * DEG)).toBe(up);
    // No gusts: the shown second does not change it either.
    expect(windHeel(base, 0, 0, 123)).toBe(up);
  });
});

describe("a box ship in a beam wind", () => {
  it("heels to where cos² of her heel meets her righting moment", () => {
    const w = beam({ kn: 80, heelPower: 2 });
    const spec: ShipSpec = { ...threeShip(), heel: { wind: w } };
    const want = staticHeel(moment(w, w.kn), 2);
    expect(want).toBeGreaterThan(2);
    const tr = simulate(spec, [], { endT: 900 });
    const got = tr.frames[tr.frames.length - 1].listDeg;
    // From port: she heels to starboard (+).
    expect(got).toBeGreaterThan(0);
    expect(Math.abs(got - want)).toBeLessThanOrEqual(0.05 * want);
    // Less than without the power (the same wind, her sails upright).
    const flat = simulate(
      { ...threeShip(), heel: { wind: beam({ kn: 80 }) } },
      [],
      { endT: 900 }
    );
    expect(flat.frames[flat.frames.length - 1].listDeg).toBeGreaterThan(got);
  });

  it("leans further in a held gust and comes back after it", () => {
    const held = gust(300, 100, { riseS: 10, holdS: 600, fallS: 10 });
    const w = beam({ heelPower: 2, gusts: [held] });
    const spec: ShipSpec = { ...threeShip(), heel: { wind: w } };
    const tr = simulate(spec, [], { endT: 1600 });
    const breeze = staticHeel(moment(w, w.kn), 2);
    const inGust = staticHeel(moment(w, held.kn), 2);
    expect(inGust).toBeGreaterThan(breeze * 1.5);
    expect(sampleTrack(tr, 290).listDeg).toBeCloseTo(breeze, 0);
    const during = sampleTrack(tr, 880).listDeg;
    expect(Math.abs(during - inGust)).toBeLessThanOrEqual(0.05 * inGust);
    expect(sampleTrack(tr, 1590).listDeg).toBeCloseTo(breeze, 0);
  });

  it("the breeze alone (withoutGusts) is the same run as no gusts", () => {
    const w = beam({ heelPower: 2, gusts: [gust(60, 60)] });
    const spec: ShipSpec = { ...threeShip(), heel: { wind: w } };
    const calm: ShipSpec = {
      ...threeShip(),
      heel: { wind: beam({ heelPower: 2 }) },
    };
    expect(simulate(spec, [], { endT: 400, gusts: false })).toEqual(
      simulate(calm, [], { endT: 400 })
    );
    expect(withoutGusts(spec).heel?.wind?.gusts).toBeUndefined();
    // A ship with no gusts is the same object.
    expect(withoutGusts(calm)).toBe(calm);
  });
});

describe("her extra ballast (withBallast)", () => {
  const spec: ShipSpec = threeShip({
    compartments: [compartment("hold", -60, 60, 12)],
    extra: {
      ballast: {
        massT: 1200,
        z: 1,
        compartmentId: "hold",
        permeability: 0.9,
      },
    },
  });

  it("adds the mass low down, lowers her KG and fills her hold's room", () => {
    const b = withBallast(spec);
    const d = spec.displacementT + 1200;
    expect(b.displacementT).toBe(d);
    expect(b.kg).toBeCloseTo((spec.displacementT * KG + 1200 * 1) / d, 9);
    expect(b.kg).toBeLessThan(KG);
    expect(b.compartments[0].permeability).toBe(0.9);
    expect(b.ballast).toBeUndefined();
  });

  it("is only stowed when asked, and a ship with none is as she is", () => {
    const plain = threeShip();
    expect(withBallast(plain)).toBe(plain);
    const off = simulate(spec, [], { endT: 200 });
    const on = simulate(spec, [], { endT: 200, ballast: true });
    // Deeper with it aboard.
    expect(on.frames[0].bodies[0].z).toBeLessThan(off.frames[0].bodies[0].z);
  });
});
