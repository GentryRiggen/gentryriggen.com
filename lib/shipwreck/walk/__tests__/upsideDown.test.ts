import { roomWaterTargets } from "../../interior";
import { concordia } from "../../ships/concordia";
import { poseidon } from "../../ships/poseidon";
import { sampleTrack, simulate, type SimTrack } from "../../sim";
import type { BodyPose } from "../../sim/track";
import { walkPlaces } from "../places";
import { shipToEarth } from "../slope";
import { stepWalker, type StepContext, type WalkerState } from "../step";
import { swimmerFrom } from "../swim";
import {
  glassZ,
  heelFromUpright,
  roomFill,
  roomWaterEarthZ,
  turnedMap,
  turnedPose,
  turnState,
  upsideDownHolds,
  upsideDownOpen,
  upsideDownStart,
  waterOverCrownM,
  waterRadiusM,
} from "../upsideDown";
import { floorZ, pointInPolygon, walkMapFor, type WalkMap } from "..";

/**
 * The Poseidon's ballroom keel up (1.28). In her real night the dome holds:
 * the ballroom keeps its air and floods over a few minutes, so it is open
 * from when she has rolled over until the water reaches a knee over the glass.
 * In a What if that smashes the dome it is full within seconds and never opens.
 */

const spec = poseidon;
const map = walkMapFor("poseidon") as WalkMap;
const ud = map.upsideDown!;
const turned = turnedMap(map, spec)!;
const DT = 0.1;
const IDLE = { forward: 0, strafe: 0, lookDx: 0, lookDy: 0 };
let domeWhole: SimTrack;
let realNight: SimTrack;

beforeAll(() => {
  const dome = spec.wave!.spots.find((s) => s.id === "ballroom")!.openings;
  domeWhole = simulate(spec, spec.realNight);
  realNight = simulate(spec, [...spec.realNight, ...dome]);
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
  it("is shut in a What if that smashes the dome: the ballroom is full by 18 s", () => {
    // At most a flicker while she is still rolling over.
    const times = openTimes(realNight);
    expect(times.length).toBeLessThanOrEqual(6);
  });

  it("opens in her real night, where the dome holds", () => {
    const times = openTimes(domeWhole);
    expect(times.length).toBeGreaterThan(100);
    // From when she has rolled over for a few minutes of shown time.
    expect(times[0]).toBeLessThan(40);
    // Open across her swing out and back (no gap).
    for (let i = 1; i < times.length; i += 1)
      expect(times[i] - times[i - 1]).toBeLessThanOrEqual(0.5);
    expect(times[times.length - 1] - times[0]).toBeGreaterThan(120);
    expect(times[times.length - 1] - times[0]).toBeLessThan(300);
  });

  it("opens only once she has rolled over", () => {
    const times = openTimes(domeWhole);
    for (const t of times) {
      const f = sampleTrack(domeWhole, t);
      expect(heelFromUpright(f.listDeg)).toBeGreaterThanOrEqual(
        ud.opensAtHeelDeg
      );
      expect(f.bodies[0].z).toBeGreaterThan(0);
    }
    // Not while she is still rolling.
    expect(openAt(domeWhole, 2)).toBe(false);
    expect(openAt(domeWhole, 10)).toBe(false);
  });

  it("closes once the room floods over a knee, and when she sinks", () => {
    const times = openTimes(domeWhole);
    const last = times[times.length - 1];
    expect(last).toBeLessThan(300);
    const f = sampleTrack(domeWhole, last + 10);
    expect(roomFill(ud, spec, f.boxWater)).toBeGreaterThan(0.45);
    expect(openAt(domeWhole, domeWhole.endT - 1)).toBe(false);
    const sunk = sampleTrack(domeWhole, domeWhole.endT - 1);
    expect(upsideDownHolds(map, sunk, false)).toBe(false);
  });

  it("is never open for a ship without the data, or once she breaks", () => {
    const other = walkMapFor("concordia") as WalkMap;
    expect(other.upsideDown).toBeUndefined();
    const f = sampleTrack(domeWhole, 100);
    expect(upsideDownOpen(other, concordia, f, false)).toBe(false);
    expect(upsideDownOpen(map, spec, f, true)).toBe(false);
  });

  it("is a Places button only while it is open", () => {
    const target = roomWaterTargets(spec);
    const placesAt = (t: number) =>
      walkPlaces("poseidon", {
        map,
        spec,
        frame: sampleTrack(domeWhole, t),
        target,
      }).map((p) => p.id);
    const times = openTimes(domeWhole);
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

describe("walking the turned room", () => {
  it("keeps a bot on the glass floor, never off its plan, until the water takes them", () => {
    const times = openTimes(domeWhole);
    let w: WalkerState = upsideDownStart(ud);
    const plan = turned.areas[0].outline;
    let k = 0;
    for (let t = times[0]; t < times[times.length - 1] + 40; t += DT) {
      const f = sampleTrack(domeWhole, t);
      const whole = f.bodies[0];
      const tp = turnedPose(whole, { ...whole });
      const water = roomWaterEarthZ(
        ud,
        spec,
        whole,
        roomFill(ud, spec, f.boxWater)
      );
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
        // The waist: they swim out beside her, a finite place.
        const sw = swimmerFrom(turnState({ ...r.state }), whole, spec, map);
        expect(Number.isFinite(sw.x) && Number.isFinite(sw.y)).toBe(true);
        return;
      }
      w = r.state;
    }
    throw new Error("the water never reached the walker");
  });
});

describe("the room's water", () => {
  it("rises from the crown through the bowl and the drum, wider as it does", () => {
    expect(waterOverCrownM(ud, 0)).toBeCloseTo(0, 6);
    let last = 0;
    let lastR = 0;
    for (let f = 0.05; f <= 1.0001; f += 0.05) {
      const h = waterOverCrownM(ud, f);
      expect(h).toBeGreaterThan(last);
      const r = waterRadiusM(ud, h);
      expect(r).toBeGreaterThanOrEqual(lastR);
      last = h;
      lastR = r;
    }
    // Full: up to the old floor, the dome's foot radius.
    expect(last).toBeCloseTo(ud.dome.rise + ud.glassRaiseM, 1);
    expect(lastR).toBeCloseTo(ud.dome.a, 5);
  });

  it("stands her glass floor over the ballroom's floor by the dome's foot height", () => {
    // Flat decks: the floor's height is one number across the room.
    expect(glassZ(ud, spec)).toBeCloseTo(
      floorZ(map, ud.room, ud.centre[0] + 9, spec) + ud.glassRaiseM,
      6
    );
  });
});
