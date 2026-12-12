import type { ShipSpec } from "../../ships/types";
import { earthZ, type Body } from "../body";
import { simulate } from "../run";
import { boxShip, compartment } from "./testShips";

/**
 * The pack ice's rules on a box ship (`spec.iceGrip` with its stern hold,
 * and `spec.cargoOff`; the Endurance's R4, sim README "The ice's hold"):
 * short runs, so they stay in the fast lane. The Endurance's own run is
 * sim/__tests__/endurance.test.ts (sims lane).
 */

const DEG = Math.PI / 180;
const LENGTH = 40;
const DRAUGHT = 3;
/** Sea water over her waterplane: t per m of draught. */
const TPM = (LENGTH * 8 * 1025) / 1000;

function iceShip(extra: Partial<ShipSpec> = {}): ShipSpec {
  return boxShip({
    length: LENGTH,
    beam: 8,
    depth: 6,
    draught: DRAUGHT,
    kg: 2.5,
    compartments: [
      compartment("aft", -20, 0, 6),
      compartment("fore", 0, 20, 6),
    ],
    extra: { cause: "crushed", ...extra },
  });
}

/** A hole low in her fore hold, open from the first event. */
const FORE_HOLE = {
  compartmentId: "fore",
  areaM2: 0.02,
  zLow: 0.5,
  zHigh: 0.7,
  x: 10,
  side: "port" as const,
};

/** Held 2 m up, 5° to starboard and 3° by the head from t = 10 to 20. */
const PACE = [
  [0, 0, 0, 0],
  [10, 2, 5, 3],
  [20, 2, 5, 3],
] as const;

/** Every probe's whole body: [t, body] (a copy of the pose and water). */
function poses(spec: ShipSpec, endT: number) {
  const out: {
    t: number;
    z: number;
    pitch: number;
    roll: number;
    wp: number;
    water: number;
    sternZ: number;
  }[] = [];
  simulate(spec, spec.realNight, {
    endT,
    probe: (p) => {
      const b = p.bodies[0] as Body;
      if (b.mode !== "float") return;
      out.push({
        t: p.t,
        z: b.z,
        pitch: b.pitch,
        roll: b.roll,
        wp: b.wp,
        water: b.cells.reduce((s, c) => s + c.water, 0),
        sternZ: earthZ(b, -LENGTH / 2, 0, DRAUGHT),
      });
    },
  });
  return out;
}

const near = (list: ReturnType<typeof poses>, t: number) =>
  list.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));

describe("the ice holds her (iceGrip)", () => {
  it("sets her pose from the pace, interpolated and held past its end", () => {
    const spec = iceShip({ iceGrip: { pace: PACE, releaseT: 60 } });
    const list = poses(spec, 50);
    const mid = near(list, 5);
    const held = near(list, 40);
    // Half way to the second point at t = 5 (she floats at her draught).
    expect(mid.z + DRAUGHT).toBeCloseTo(1, 1);
    expect(mid.roll / DEG).toBeCloseTo(2.5, 1);
    expect(mid.pitch / DEG).toBeCloseTo(1.5, 1);
    // Held at the last point, no motion.
    expect(held.roll / DEG).toBeCloseTo(5, 3);
    expect(held.pitch / DEG).toBeCloseTo(3, 3);
    expect(held.wp).toBe(0);
  });

  it("floods by physics while she is held", () => {
    const spec = iceShip({
      iceGrip: { pace: PACE, releaseT: 600 },
      realNight: [FORE_HOLE],
    });
    const list = poses(spec, 300);
    expect(near(list, 100).water).toBeGreaterThan(0);
    expect(near(list, 290).water).toBeGreaterThan(near(list, 100).water);
    // The pose is still the pace's, however much water is in her.
    expect(near(list, 290).pitch / DEG).toBeCloseTo(3, 3);
  });

  it("lets her go at the release: physics moves her from the held pose", () => {
    const spec = iceShip({ iceGrip: { pace: PACE, releaseT: 30 } });
    const list = poses(spec, 200);
    const before = near(list, 29);
    const after = near(list, 200);
    expect(before.roll / DEG).toBeCloseTo(5, 3);
    // Lifted 2 m by the ice, she falls back to her own waterline and
    // rights herself.
    expect(after.z).toBeLessThan(before.z - 1);
    expect(Math.abs(after.roll / DEG)).toBeLessThan(1);
    expect(Math.abs(after.pitch / DEG)).toBeLessThan(0.5);
  });
});

describe("the floe holds her stern (iceGrip.sternHold)", () => {
  // Her fore hold flooded while held level, then her bow let go first.
  const pace = [[0, 0, 0, 0]] as const;
  const spec = (forS: number, pitchDeg: number) =>
    iceShip({
      realNight: [{ ...FORE_HOLE, areaM2: 0.2 }],
      iceGrip: {
        pace,
        releaseT: 400,
        sternHold: { x: -LENGTH / 2, z: DRAUGHT, forS, pitchDeg },
      },
    });

  it("keeps her sternpost where it was while her bow goes down", () => {
    const list = poses(spec(30, 45), 460);
    const at = near(list, 400).sternZ;
    for (const p of list.filter((q) => q.t > 400 && q.t < 429))
      expect(p.sternZ).toBeCloseTo(at, 3);
    // Her flooded bow goes down about the hinge.
    const swing = list.filter((q) => q.t > 400 && q.t < 429);
    expect(Math.max(...swing.map((q) => q.pitch)) / DEG).toBeGreaterThan(3);
  });

  it("lets her stern go after forS, or at pitchDeg", () => {
    const byTime = poses(spec(5, 45), 460);
    const at = near(byTime, 400).sternZ;
    // Free after five seconds: her stern moves.
    expect(Math.abs(near(byTime, 440).sternZ - at)).toBeGreaterThan(0.01);
    const byPitch = poses(spec(60, 0.5), 460);
    expect(Math.abs(near(byPitch, 440).sternZ - at)).toBeGreaterThan(0.01);
  });
});

describe("weight taken off her (cargoOff)", () => {
  it("lightens her: she rises by its weight over her waterplane", () => {
    const off = 40;
    const spec = iceShip({
      cargoOff: [{ t: 10, what: "test", massT: off, x: 0, z: 2 }],
    });
    const list = poses(spec, 400);
    const rise = list[list.length - 1].z - near(list, 9).z;
    expect(rise).toBeCloseTo(off / TPM, 2);
  });

  it("gives its room in a space back to the sea", () => {
    const run = (volumeM3: number) => {
      const spec = iceShip({
        realNight: [FORE_HOLE],
        cargoOff: [
          {
            t: 0,
            what: "test",
            massT: 0.001,
            x: 10,
            z: 1,
            compartmentId: "fore",
            volumeM3,
          },
        ],
      });
      return simulate(spec, spec.realNight, { endT: 3000 });
    };
    // Same hole, more room: more water when she settles.
    const plain = run(0);
    const roomy = run(100);
    const last = (t: ReturnType<typeof run>) =>
      t.frames[t.frames.length - 1].waterAboardT;
    expect(last(roomy)).toBeGreaterThan(last(plain));
  });
});
