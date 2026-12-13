import { MARY_LIVERIES, SHIP_IDS, SHIPS, getShip } from "../../ships";
import {
  MARY_DISPLACEMENT_T,
  MARY_KG,
  MARY_NO_TROOPS_KG,
  MARY_NO_TROOPS_T,
  MARY_TROOPS,
  mary,
} from "../../ships/mary";
import type { SimOptions } from "../run";
import { simulate, withoutTroops } from "../run";
import { rogueGroup, rulePeakDeg, waveStartT } from "../wave";
import { stormOf } from "../waves";

/**
 * The Queen Mary and the giant wave of 1942 (spec
 * docs/superpowers/specs/2026-12-12-shipwreck-queen-mary-design.md,
 * R1–R6, R8): her data, her real run and her What ifs (a sims-lane test:
 * jest.sims.js; a few seconds a run).
 *
 * Her roll comes from the wave's blow (R4: physics with stated inputs, no
 * rule), so nothing here pins the reported 52°: the peak is printed and
 * held to a band wide enough for the inputs' ranges (the README's
 * calibration table).
 */

const DEG = Math.PI / 180;

interface Ride {
  outcome: string;
  /** Her roll at its furthest (deg, + to starboard). */
  peakDeg: number;
  /** Shown seconds after the wave's start of that peak. */
  peakAfterS: number;
  /** Shown seconds after the wave's start she is last past 5°. */
  backAfterS: number;
  endT: number;
  events: readonly string[];
}

function ride(opts: SimOptions = {}): Ride {
  const rolls: [number, number][] = [];
  const tr = simulate(mary, [], {
    ...opts,
    probe: (p) => rolls.push([p.t, p.bodies[0].roll / DEG]),
  });
  for (const [, r] of rolls) expect(Number.isFinite(r)).toBe(true);
  const t0 = waveStartT(rogueGroup(stormOf(mary, "real"))!);
  let peakDeg = 0;
  let peakT = 0;
  let lastPast5 = t0;
  for (const [t, r] of rolls) {
    if (Math.abs(r) > Math.abs(peakDeg)) {
      peakDeg = r;
      peakT = t;
    }
    if (Math.abs(r) > 5) lastPast5 = t;
  }
  return {
    outcome: tr.outcome,
    peakDeg,
    peakAfterS: peakT - t0,
    backAfterS: lastPast5 - t0,
    endT: tr.endT,
    events: tr.events.map((e) => e.kind),
  };
}

describe("the Queen Mary's data", () => {
  it("is in the registry, a giant wave at 2:30 in the afternoon", () => {
    expect(getShip("mary")).toBe(mary);
    expect(SHIPS.mary).toBe(mary);
    expect(SHIP_IDS).toContain("mary");
    expect(mary.cause).toBe("wave");
    expect(mary.clockStartS).toBe(14 * 3600 + 30 * 60);
    expect(mary.realNight).toEqual([]);
    expect(mary.loa).toBeCloseTo(310.7, 1);
    expect(mary.lbp).toBeCloseTo(294.1, 1);
    expect(mary.serviceSpeedKn).toBe(28.5);
  });

  it("carries her soldiers: 1,250 t at 24 m on 77,392 t at KG 13.0 (R2)", () => {
    expect(mary.troops).toEqual(MARY_TROOPS);
    expect(MARY_DISPLACEMENT_T).toBe(78642);
    expect(mary.displacementT).toBe(MARY_NO_TROOPS_T + MARY_TROOPS.massT);
    expect(MARY_KG).toBeCloseTo(13.175, 3);
    const light = withoutTroops(mary);
    expect(light.displacementT).toBe(MARY_NO_TROOPS_T);
    expect(light.kg).toBeCloseTo(MARY_NO_TROOPS_KG, 9);
    expect(light.troops).toBeUndefined();
  });

  it("has a GM of 0.8–3 m upright, stiffer without her soldiers", () => {
    const gmOf = (spec: typeof mary) => {
      const tr = simulate(
        {
          ...spec,
          wave: undefined,
          storm: undefined,
          rideOut: undefined,
          tcg: 0.1,
        },
        [],
        { endT: 600 }
      );
      return 0.1 / Math.tan(Math.abs(tr.frames.at(-1)!.listDeg) * DEG);
    };
    const withThem = gmOf(mary);
    const without = gmOf(withoutTroops(mary));
    expect(withThem).toBeGreaterThanOrEqual(0.8);
    expect(without).toBeLessThanOrEqual(3);
    expect(without).toBeGreaterThan(withThem);
  });

  it("meets one 28 m wave from her starboard beam a minute in (R3)", () => {
    const g = mary.wave!.group;
    expect(g.heightM).toBe(28);
    expect(g.count).toBe(1);
    expect(g.periodS).toBe(13);
    expect(g.dirDeg).toBe(90);
    expect(mary.preRollS).toBe(60);
    expect(mary.wave!.blow).toBeDefined();
    // A blow, never a rule (R4).
    expect(rulePeakDeg(mary, "real")).toBeNull();
    expect(rulePeakDeg(mary, "smaller")).toBeNull();
    expect(mary.rideOut).toEqual({ afterS: 240, maxListDeg: 5 });
    expect(mary.endS!).toBeGreaterThan(mary.rideOut!.afterS);
  });

  it("starts in her wartime grey, with Cunard's paint to pick (R7)", () => {
    expect(MARY_LIVERIES.filter((l) => l.default).map((l) => l.id)).toEqual([
      "grey-1942",
    ]);
    expect(MARY_LIVERIES.some((l) => l.id === "cunard-1936")).toBe(true);
    expect(MARY_LIVERIES.some((l) => l.id === "fun-cunard")).toBe(false);
  });
});

describe("the Queen Mary's real run (R4–R6)", () => {
  const real = ride();

  it("heels far to port, rights herself and rides it out", () => {
    // Her peak (the README's calibration: about 39° to port).
    process.stdout.write(
      `Queen Mary: peak ${real.peakDeg.toFixed(1)}° ${real.peakAfterS.toFixed(1)} s after the wave; back within 5° ${real.backAfterS.toFixed(1)} s after it; ${real.outcome} at ${real.endT.toFixed(1)} s\n`
    );
    expect(real.peakDeg).toBeLessThan(-30);
    expect(real.peakDeg).toBeGreaterThan(-55);
    expect(real.peakAfterS).toBeGreaterThan(0);
    expect(real.peakAfterS).toBeLessThan(10);
    expect(real.backAfterS).toBeLessThan(90);
    expect(real.events).not.toContain("capsized");
    expect(real.outcome).toBe("floated");
    // `rideOut` ends it, before her `endS`.
    expect(real.endT).toBeLessThan(mary.endS!);
  });

  it("heels about as far without her soldiers (R2: her inertia sets it)", () => {
    // Not a What if (R8): lighter and stiffer, she heels a fraction of a
    // degree less, as the blow's half second is too short for her
    // stability to matter (README, her calibration).
    const light = ride({ troops: false });
    process.stdout.write(
      `Queen Mary, no soldiers: peak ${light.peakDeg.toFixed(1)}°\n`
    );
    expect(Math.abs(light.peakDeg)).toBeLessThanOrEqual(Math.abs(real.peakDeg));
    expect(Math.abs(real.peakDeg) - Math.abs(light.peakDeg)).toBeLessThan(2);
    expect(light.outcome).toBe("floated");
  });

  it("heels much less on a smaller wave, and hardly at all from ahead (R8)", () => {
    const smaller = ride({ wave: "smaller" });
    const ahead = ride({ wave: "ahead" });
    expect(Math.abs(smaller.peakDeg)).toBeLessThan(Math.abs(real.peakDeg) / 3);
    expect(Math.abs(ahead.peakDeg)).toBeLessThan(5);
    expect(smaller.outcome).toBe("floated");
    expect(ahead.outcome).toBe("floated");
  });
});
