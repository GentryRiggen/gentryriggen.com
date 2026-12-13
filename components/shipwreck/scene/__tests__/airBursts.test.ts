import { fitzgerald } from "@/lib/shipwreck/ships/fitzgerald";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import type { ShipSpec, StormSpec } from "@/lib/shipwreck/ships/types";
import { buildHull } from "@/lib/shipwreck/sim/geometry";
import type { SimEvent } from "@/lib/shipwreck/sim/events";
import type { BodyPose, SimFrame, SimTrack } from "@/lib/shipwreck/sim/track";
import { shipToThree } from "../cameraMath";
import {
  AIR_DEEP_M,
  AIR_MAX_R_M,
  AIR_NIGHT_LIT,
  AIR_R0_M,
  AIR_RQ,
  AirBursts,
  airBurstOf,
  airRate,
  airVentsOf,
  compartmentFillAt,
} from "../damageFx/airBursts";
import {
  FX_BUDGET,
  FX_POOL,
  FxBuffer,
  type DamageFxFrame,
} from "../damageFx/fxFrame";
import { createSceneRuntime } from "../runtime";

/**
 * Air bursting out as her spaces fill: the pure mappings (rate from the
 * fill, burst from rate and depth) and the effect on a synthetic track
 * (follows the shown time; seeking back and forth gives the same frame).
 */

describe("airRate", () => {
  it("is zero before the space starts to fill", () => {
    expect(airRate(0, 0, 6, 5000)).toBe(0);
    expect(airRate(0.3, 0.3, 6, 5000)).toBe(0);
  });

  it("grows with the water coming in", () => {
    const slow = airRate(0.2, 0.19, 6, 5000);
    const fast = airRate(0.3, 0.2, 6, 5000);
    expect(slow).toBeGreaterThan(0);
    expect(fast).toBeGreaterThan(slow);
    // The volume of water in over the window, per second.
    expect(fast).toBeCloseTo((0.1 * 5000) / 6, 6);
  });

  it("fades near full and stops once full or draining", () => {
    expect(airRate(0.98, 0.9, 6, 5000)).toBeLessThan(
      airRate(0.5, 0.42, 6, 5000)
    );
    expect(airRate(1, 0.9, 6, 5000)).toBe(0);
    expect(airRate(0.995, 0.9, 6, 5000)).toBe(0);
    expect(airRate(0.4, 0.5, 6, 5000)).toBe(0);
    expect(airRate(0.5, 0.4, 0, 5000)).toBe(0);
  });
});

describe("airBurstOf", () => {
  it("shows nothing without air coming out", () => {
    const b = airBurstOf(0, 1);
    expect(b.spray).toBe(0);
    expect(b.bubbles).toBe(0);
  });

  it("boils the sea over a shallow vent, weaker deeper, none deep", () => {
    const shallow = airBurstOf(10, 1);
    const deeper = airBurstOf(10, 6);
    expect(shallow.bubbles).toBeGreaterThan(0.5);
    expect(shallow.spray).toBe(0);
    expect(deeper.bubbles).toBeGreaterThan(0);
    expect(deeper.bubbles).toBeLessThan(shallow.bubbles);
    const deep = airBurstOf(10, AIR_DEEP_M + 0.1);
    expect(deep.bubbles).toBe(0);
    expect(deep.spray).toBe(0);
    expect(airBurstOf(1000, 40).bubbles).toBe(0);
  });

  it("sprays from a vent just over the sea, whispers from a high one", () => {
    const low = airBurstOf(10, -1);
    const high = airBurstOf(10, -12);
    expect(low.spray).toBeGreaterThan(0.5);
    expect(low.bubbles).toBe(0);
    expect(high.spray).toBeGreaterThan(0);
    expect(high.spray).toBeLessThan(0.15);
    expect(airBurstOf(10, -30).spray).toBe(0);
  });

  it("is stronger and bigger with more air", () => {
    const less = airBurstOf(1, -1);
    const more = airBurstOf(20, -1);
    expect(more.spray).toBeGreaterThan(less.spray);
    expect(more.sizeM).toBeGreaterThan(less.sizeM);
    expect(airBurstOf(20, 2).bubbles).toBeGreaterThan(airBurstOf(1, 2).bubbles);
  });

  it("boils wider by the root of the rate, up to a cap", () => {
    expect(airBurstOf(1, 0).radiusM).toBeCloseTo(AIR_R0_M + AIR_RQ, 9);
    expect(airBurstOf(4, 0).radiusM).toBeCloseTo(AIR_R0_M + 2 * AIR_RQ, 9);
    expect(airBurstOf(1000, 0).radiusM).toBe(AIR_MAX_R_M);
  });

  it("blows its gouts 2 to 8 m high by the rate", () => {
    const least = airBurstOf(0.05, -0.5).heightM;
    const most = airBurstOf(100, -0.5).heightM;
    expect(least).toBeGreaterThanOrEqual(2);
    expect(least).toBeLessThan(3);
    expect(most).toBeCloseTo(8, 9);
    expect(airBurstOf(1, -0.5).heightM).toBeGreaterThan(least);
  });

  it("writes into the object it is given", () => {
    const out = { spray: 9, bubbles: 9, heightM: 9, radiusM: 9, sizeM: 9 };
    expect(airBurstOf(0, 0, out)).toBe(out);
    expect(out).toEqual({
      spray: 0,
      bubbles: 0,
      heightM: 0,
      radiusM: 0,
      sizeM: 0,
    });
  });
});

describe("airVentsOf", () => {
  it("gives every compartment vents whose shares add to one", () => {
    for (const spec of [titanic, fitzgerald]) {
      const vents = airVentsOf(spec, buildHull(spec));
      spec.compartments.forEach((c, i) => {
        const own = vents.filter((v) => v.comp === i);
        expect(own.length).toBeGreaterThan(0);
        expect(own.length).toBeLessThanOrEqual(4);
        const sum = own.reduce((s, v) => s + v.weight, 0);
        expect(sum).toBeCloseTo(1, 9);
        for (const v of own) {
          expect(v.x).toBeGreaterThanOrEqual(c.fromX - 1e-6);
          expect(v.x).toBeLessThanOrEqual(c.toX + 1e-6);
        }
      });
    }
  });

  it("uses a ship's own deck openings where she has them", () => {
    const vents = airVentsOf(fitzgerald, buildHull(fitzgerald));
    const openings = fitzgerald.deckOpenings ?? [];
    expect(openings.length).toBeGreaterThan(0);
    const withOpenings = new Set(openings.map((o) => o.compartmentId));
    for (const v of vents) {
      if (!withOpenings.has(fitzgerald.compartments[v.comp].id)) continue;
      expect(
        openings.some((o) => o.x === v.x && o.y === v.y && o.z === v.z)
      ).toBe(true);
    }
  });
});

// --- A synthetic track: Titanic's forepeak fills from 50 s to 150 s.

const spec = titanic;
const hull = buildHull(spec);
const FWD = spec.compartments.length - 1;
const fwd = spec.compartments[FWD];
const FWD_MID = (fwd.fromX + fwd.toX) / 2;

function fillOf(t: number): number {
  return Math.min(1, Math.max(0, (t - 50) / 100));
}

function trackWith(
  poseZ: number,
  extra: Partial<SimTrack> = {},
  part: BodyPose["part"] = "whole"
): SimTrack {
  const frames: SimFrame[] = [];
  for (let t = 0; t <= 200; t += 1) {
    const water = spec.compartments.map(() => 0);
    water[FWD] = fillOf(t);
    frames.push({
      t,
      realT: t,
      bodies: [{ part, x: 0, y: 0, z: poseZ, pitch: 0, roll: 0, yaw: 0 }],
      water,
      waterAboardT: 0,
      trimDeg: 0,
      listDeg: 0,
      power: 1,
      groundedParts: [],
    });
  }
  return {
    frames,
    events: [],
    outcome: "sank",
    sankAtT: null,
    brokeAtT: null,
    breakX: null,
    endT: 200,
    ...extra,
  };
}

/** Her forward deck `under` metres under a calm sea. */
function trackUnder(under: number): SimTrack {
  return trackWith(-spec.sheerZ(FWD_MID) - under);
}

function frameOf(
  track: SimTrack,
  t: number,
  over: Partial<DamageFxFrame> = {}
): DamageFxFrame {
  const i = Math.max(0, Math.min(track.frames.length - 1, Math.floor(t)));
  return {
    spec,
    hull,
    track,
    frame: track.frames[i],
    t,
    wall: 7.25,
    played: 7.25,
    dt: 1 / 60,
    quality: "high",
    reducedMotion: false,
    day: true,
    openings: [],
    hits: [],
    seaY: () => 0,
    runtime: createSceneRuntime(),
    ...over,
  };
}

function run(fx: AirBursts, f: DamageFxFrame): FxBuffer {
  const buf = new FxBuffer(FX_POOL);
  fx.update(f, buf);
  return buf;
}

function snapshot(buf: FxBuffer) {
  return {
    n: buf.n,
    P: Array.from(buf.P.subarray(0, buf.n * 3)),
    C: Array.from(buf.C.subarray(0, buf.n * 4)),
    S: Array.from(buf.S.subarray(0, buf.n)),
  };
}

describe("AirBursts on a track", () => {
  it("reads the compartment's fill between frames", () => {
    const track = trackUnder(1);
    expect(compartmentFillAt(track, FWD, 100.5)).toBeCloseTo(0.505, 9);
    expect(compartmentFillAt(track, FWD, -5)).toBe(0);
    expect(compartmentFillAt(track, FWD, 500)).toBe(1);
  });

  it("bursts only while her space fills, and stops once it is full", () => {
    const track = trackUnder(1);
    const fx = new AirBursts(spec, hull);
    expect(run(fx, frameOf(track, 20)).n).toBe(0);
    const filling = run(fx, frameOf(track, 100));
    expect(filling.n).toBeGreaterThan(0);
    expect(filling.n).toBeLessThanOrEqual(FX_BUDGET.high.air);
    expect(run(fx, frameOf(track, 180)).n).toBe(0);
  });

  it("boils on the sea right over her sunken foredeck", () => {
    const track = trackUnder(2);
    const fx = new AirBursts(spec, hull);
    const buf = run(fx, frameOf(track, 100));
    expect(buf.n).toBeGreaterThan(0);
    const at = shipToThree(track.frames[100].bodies[0], [fwd.fromX, 0, 0]);
    const to = shipToThree(track.frames[100].bodies[0], [fwd.toX, 0, 0]);
    for (let i = 0; i < buf.n; i += 1) {
      const x = buf.P[i * 3];
      const y = buf.P[i * 3 + 1];
      // On the sea (not under it), over the compartment.
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(3);
      expect(x).toBeGreaterThan(Math.min(at[0], to[0]) - 12);
      expect(x).toBeLessThan(Math.max(at[0], to[0]) + 12);
      expect(buf.C[i * 4 + 3]).toBeGreaterThanOrEqual(0);
      expect(buf.C[i * 4 + 3]).toBeLessThanOrEqual(1);
    }
  });

  it("lays the boil flat on the sea, a few blobs heaving up", () => {
    const track = trackUnder(2);
    const buf = run(new AirBursts(spec, hull), frameOf(track, 100));
    let flat = 0;
    for (let i = 0; i < buf.n; i += 1) {
      if (buf.S[i] < 0) {
        flat += 1;
        expect(buf.P[i * 3 + 1]).toBeLessThan(0.2);
      } else expect(buf.P[i * 3 + 1]).toBeLessThan(1.5);
    }
    expect(flat).toBeGreaterThan(buf.n / 2);
  });

  it("blows white gouts up from a vent just over the sea", () => {
    const track = trackUnder(-0.5);
    const fx = new AirBursts(spec, hull);
    let top = 0;
    for (let k = 0; k < 10; k += 1) {
      const buf = run(fx, frameOf(track, 100, { wall: k * 0.31 }));
      for (let i = 0; i < buf.n; i += 1)
        if (buf.S[i] > 0) top = Math.max(top, buf.P[i * 3 + 1]);
    }
    expect(top).toBeGreaterThan(2);
  });

  it("is lit by her lamps at night, plain white once they are out", () => {
    const track = trackUnder(1);
    const fx = new AirBursts(spec, hull);
    const colour = (power: number) => {
      const frame = { ...track.frames[100], power };
      const buf = run(fx, frameOf(track, 100, { day: false, frame }));
      expect(buf.n).toBeGreaterThan(0);
      for (let i = 0; i < buf.n; i += 1) {
        expect(buf.C[i * 4 + 1]).toBe(buf.C[i * 4]);
        expect(buf.C[i * 4 + 2]).toBe(buf.C[i * 4]);
      }
      return buf.C[0];
    };
    expect(colour(1)).toBeCloseTo(1 + AIR_NIGHT_LIT, 6);
    expect(colour(0)).toBe(1);
  });

  it("shows nothing from a deep space", () => {
    const fx = new AirBursts(spec, hull);
    expect(run(fx, frameOf(trackUnder(AIR_DEEP_M + 5), 100)).n).toBe(0);
  });

  it("follows the shown time: seeking back gives the same frame", () => {
    const track = trackUnder(1);
    const fx = new AirBursts(spec, hull);
    const first = snapshot(run(fx, frameOf(track, 100)));
    run(fx, frameOf(track, 180));
    run(fx, frameOf(track, 20));
    const again = snapshot(run(fx, frameOf(track, 100)));
    expect(again).toEqual(first);
    // A fresh effect at the same moment draws the same too.
    const fresh = snapshot(run(new AirBursts(spec, hull), frameOf(track, 100)));
    expect(fresh).toEqual(first);
  });

  it("keeps to each tier's budget", () => {
    const track = trackUnder(0.2);
    const fx = new AirBursts(spec, hull);
    for (const quality of ["high", "medium", "low"] as const) {
      const buf = run(fx, frameOf(track, 100, { quality }));
      expect(buf.n).toBeGreaterThan(0);
      expect(buf.n).toBeLessThanOrEqual(FX_BUDGET[quality].air);
    }
  });

  it("is calmer with reduced motion: lower spray", () => {
    const track = trackUnder(-1);
    const fx = new AirBursts(spec, hull);
    const top = (buf: FxBuffer) => {
      let m = -Infinity;
      for (let i = 0; i < buf.n; i += 1) m = Math.max(m, buf.P[i * 3 + 1]);
      return m;
    };
    let busy = 0;
    let calm = 0;
    for (let k = 0; k < 20; k += 1) {
      const wall = k * 0.37;
      busy = Math.max(busy, top(run(fx, frameOf(track, 100, { wall }))));
      calm = Math.max(
        calm,
        top(run(fx, frameOf(track, 100, { wall, reducedMotion: true })))
      );
    }
    expect(busy).toBeGreaterThan(0);
    expect(calm).toBeLessThan(busy);
  });

  it("rides the part that holds the vent once she has broken", () => {
    const z = -spec.sheerZ(FWD_MID) - 1;
    const broken = trackWith(z, { breakX: 0, brokeAtT: 0 }, "bow");
    const fx = new AirBursts(spec, hull);
    expect(run(fx, frameOf(broken, 100)).n).toBeGreaterThan(0);
    // Only the stern is left in the frame: the bow's vents draw nothing.
    const sternOnly = trackWith(z, { breakX: 0, brokeAtT: 0 }, "stern");
    expect(run(fx, frameOf(sternOnly, 100)).n).toBe(0);
  });

  it("leaves the Poseidon's keel-up air to her own bubbles", () => {
    const wave: ShipSpec = { ...spec, cause: "wave" };
    const capsized: SimEvent = { t: 60, realT: 60, kind: "capsized" };
    const track = trackWith(-spec.sheerZ(FWD_MID) - 1, {
      storm: {} as StormSpec,
      events: [capsized],
    });
    const fx = new AirBursts(wave, hull);
    expect(run(fx, frameOf(track, 55, { spec: wave })).n).toBeGreaterThan(0);
    expect(run(fx, frameOf(track, 100, { spec: wave })).n).toBe(0);
  });
});
