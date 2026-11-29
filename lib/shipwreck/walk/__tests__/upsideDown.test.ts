import { roomWaterTargets } from "../../interior";
import { concordia } from "../../ships/concordia";
import { poseidon } from "../../ships/poseidon";
import { sampleTrack, simulate, type SimTrack } from "../../sim";
import type { BodyPose } from "../../sim/track";
import { leanFromUpright } from "../../lean";
import { walkPlaces } from "../places";
import { shipToEarth } from "../slope";
import { stepWalker, type StepContext, type WalkerState } from "../step";
import { swimmerFrom } from "../swim";
import {
  glassZ,
  roomWaterEarthZ,
  turnedMap,
  turnedPose,
  turnState,
  upsideDownHolds,
  upsideDownOpen,
  upsideDownStart,
  waterOverGlassM,
  waterRadiusM,
} from "../upsideDown";
import { floorZ, pointInPolygon, walkMapFor, type WalkMap } from "..";

/**
 * The Poseidon's ballroom keel up (1.28). An air pocket stays trapped there
 * (a ruling: `waterRise`, never the sim's box fill, which her real night
 * floods by 18 s), so the room opens in her real night once she is keel up
 * and stays open until the ruled water reaches the waist.
 */

const spec = poseidon;
const map = walkMapFor("poseidon") as WalkMap;
const ud = map.upsideDown!;
const turned = turnedMap(map, spec)!;
const DT = 0.1;
const IDLE = { forward: 0, strafe: 0, lookDx: 0, lookDy: 0 };
let real: SimTrack;
let smashed: SimTrack;

beforeAll(() => {
  const dome = spec.wave!.spots.find((s) => s.id === "ballroom")!.openings;
  real = simulate(spec, spec.realNight);
  smashed = simulate(spec, [...spec.realNight, ...dome]);
});

function openAt(track: SimTrack, t: number, m: WalkMap = map): boolean {
  const f = sampleTrack(track, t);
  return upsideDownOpen(
    m,
    spec,
    f,
    f.bodies.some((b) => b.part !== "whole")
  );
}

function openTimes(track: SimTrack): number[] {
  const out: number[] = [];
  for (let t = 0; t < track.endT; t += 0.5) if (openAt(track, t)) out.push(t);
  return out;
}

function ctxFor(tpose: BodyPose, waterZ: () => number): StepContext {
  return {
    map: turned,
    spec,
    pose: tpose,
    breakX: null,
    seaZ: () => 0,
    interiorsOpen: true,
    waterZ,
  };
}

describe("when the upside-down ballroom opens", () => {
  it("opens in her real night once she is keel up, for a few minutes", () => {
    const times = openTimes(real);
    // From soon after the wave has rolled her over...
    expect(times[0]).toBeGreaterThan(10);
    expect(times[0]).toBeLessThan(40);
    // ...with no gap, to a little before the waist (shown 3-4 minutes).
    for (let i = 1; i < times.length; i += 1)
      expect(times[i] - times[i - 1]).toBeLessThanOrEqual(0.5);
    const minutes = (times[times.length - 1] - times[0]) / 60;
    expect(minutes).toBeGreaterThan(2);
    expect(minutes).toBeLessThan(4);
  });

  it("opens only once she has rolled over, her keel out of the sea", () => {
    for (const t of openTimes(real)) {
      const f = sampleTrack(real, t);
      expect(leanFromUpright(f.listDeg)).toBeGreaterThanOrEqual(
        ud.opensAtHeelDeg
      );
      expect(f.bodies[0].z).toBeGreaterThan(0);
    }
    expect(openAt(real, 2)).toBe(false);
    expect(openAt(real, 10)).toBe(false);
  });

  it("is the same whichever spots the wave smashes: the water is a ruling", () => {
    const a = openTimes(real);
    const b = openTimes(smashed);
    expect(b.length).toBeGreaterThan(100);
    expect(b[b.length - 1]).toBeCloseTo(a[a.length - 1], 0);
  });

  it("shuts once the water is over a knee, and when she sinks", () => {
    const times = openTimes(real);
    const last = times[times.length - 1];
    expect(waterOverGlassM(ud, last + 1)).toBeGreaterThan(0.5);
    expect(openAt(real, last + 20)).toBe(false);
    const sunk = sampleTrack(real, real.endT - 1);
    expect(upsideDownHolds(map, sunk, false)).toBe(false);
    expect(openAt(real, real.endT - 1)).toBe(false);
  });

  it("is never open for a ship without the data, or once she breaks", () => {
    const other = walkMapFor("concordia") as WalkMap;
    expect(other.upsideDown).toBeUndefined();
    const f = sampleTrack(real, 100);
    expect(upsideDownOpen(other, concordia, f, false)).toBe(false);
    expect(upsideDownOpen(map, spec, f, true)).toBe(false);
    expect(upsideDownOpen(map, spec, f, false)).toBe(true);
  });

  it("is a Places button only while it is open", () => {
    const target = roomWaterTargets(spec);
    const placesAt = (t: number) =>
      walkPlaces("poseidon", {
        map,
        spec,
        frame: sampleTrack(real, t),
        target,
      }).map((p) => p.id);
    const times = openTimes(real);
    expect(placesAt(times[0])).toContain("upside-down");
    expect(placesAt(times[times.length - 1] + 40)).not.toContain("upside-down");
    expect(placesAt(2)).not.toContain("upside-down");
  });
});

describe("the turned frame", () => {
  const pose: BodyPose = {
    part: "whole",
    x: 40,
    y: -12,
    z: 6,
    pitch: 0.02,
    roll: (178 * Math.PI) / 180,
    yaw: 0.7,
  };

  it("puts the walker's feet on her glass floor", () => {
    const tp = turnedPose(pose, { ...pose });
    const x = ud.centre[0] + 3;
    const y = 2.5;
    const turnedFeet = shipToEarth(tp, [
      x,
      y,
      floorZ(turned, ud.room, x, spec, y),
    ]);
    const realFeet = shipToEarth(pose, [x, -y, glassZ(ud, spec)]);
    for (let i = 0; i < 3; i += 1)
      expect(turnedFeet[i]).toBeCloseTo(realFeet[i], 6);
  });

  it("is upright there: the floor's slope is her angle from keel-up", () => {
    const ctx = ctxFor(turnedPose(pose, { ...pose }), () => -1e3);
    const r = stepWalker(upsideDownStart(ud), IDLE, ctx, 0.05);
    expect(r.slopeDeg).toBeCloseTo(2, 0);
  });

  it("turns a state to her frame and back", () => {
    const w: WalkerState = {
      part: "whole",
      area: "ballroom",
      x: 1,
      y: 2,
      yaw: 0.4,
    };
    expect(turnState(turnState(w))).toEqual(w);
    expect(turnState(w).y).toBe(-2);
  });
});

describe("leaving into the sea", () => {
  it("keeps the camera's heading: the swimmer faces the way the walker did", () => {
    const whole: BodyPose = {
      part: "whole",
      x: 0,
      y: 0,
      z: 8,
      pitch: 0,
      roll: Math.PI,
      yaw: 0.9,
    };
    const walker: WalkerState = {
      part: "whole",
      area: ud.room,
      x: ud.centre[0] + 2,
      y: 3,
      yaw: 0.6,
    };
    // The turned camera looks along pose.yaw + yaw; WalkRunner hands
    // swimmerFrom her frame's y (negated) and the same yaw.
    const sw = swimmerFrom({ ...walker, y: -walker.y }, whole, spec, map);
    expect(sw.yaw).toBeCloseTo(whole.yaw + walker.yaw, 9);
  });
});

describe("walking the turned room", () => {
  it("keeps a bot on the glass floor, never off its plan, until the water takes them", () => {
    const times = openTimes(real);
    let w: WalkerState = upsideDownStart(ud);
    const plan = turned.areas[0].outline;
    let k = 0;
    for (let t = times[0]; t < times[times.length - 1] + 60; t += DT) {
      const f = sampleTrack(real, t);
      const whole = f.bodies[0];
      const tp = turnedPose(whole, { ...whole });
      const water = roomWaterEarthZ(ud, spec, whole, f.t);
      k += 1;
      // A wandering stick that runs into the wall now and then.
      const input = {
        forward: 1,
        strafe: Math.sin(k / 9),
        lookDx: Math.cos(k / 13) * 30,
        lookDy: 0,
      };
      const r = stepWalker(
        w,
        input,
        ctxFor(tp, () => water),
        DT
      );
      expect(r.overboard).toBeUndefined();
      expect(r.state.area).toBe(ud.room);
      expect(pointInPolygon([r.state.x, r.state.y], plan)).toBe(true);
      if (r.inWater) {
        // The waist, 3-4 minutes in: they swim out beside her.
        expect(waterOverGlassM(ud, t)).toBeGreaterThan(0.8);
        const sw = swimmerFrom({ ...r.state, y: -r.state.y }, whole, spec, map);
        expect(Number.isFinite(sw.x) && Number.isFinite(sw.y)).toBe(true);
        return;
      }
      w = r.state;
    }
    throw new Error("the water never reached the walker");
  });
});

describe("the room's water", () => {
  it("rises on the ruled curve: under the glass at settle, over it at 2 minutes, at the waist by 4", () => {
    const at = (s: number) => waterOverGlassM(ud, ud.waterRise.settledAtS + s);
    expect(at(-5)).toBeLessThan(-3);
    expect(at(0)).toBeLessThan(-3);
    expect(at(120)).toBeCloseTo(0, 6);
    expect(at(210)).toBeCloseTo(1, 6);
    expect(at(240)).toBeLessThan(at(300));
    // Never falls.
    let last = -Infinity;
    for (let s = 0; s < 400; s += 5) {
      expect(at(s)).toBeGreaterThanOrEqual(last);
      last = at(s);
    }
  });

  it("is wider as it rises through the dome's bowl", () => {
    expect(waterRadiusM(ud, 0)).toBe(0);
    let last = 0;
    for (let h = 0.5; h <= ud.dome.rise + 1; h += 0.5) {
      const r = waterRadiusM(ud, h);
      expect(r).toBeGreaterThanOrEqual(last);
      last = r;
    }
    expect(last).toBeCloseTo(ud.dome.a, 5);
  });

  it("stands her glass floor over the ballroom's floor by the dome's foot height", () => {
    expect(glassZ(ud, spec)).toBeCloseTo(
      floorZ(map, ud.room, ud.centre[0] + 9, spec) + ud.glassRaiseM,
      6
    );
  });
});
