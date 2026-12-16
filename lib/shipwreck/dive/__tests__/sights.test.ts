import { getShip } from "../../ships";
import { winterhaven } from "../../ships/winterhaven";
import type { BodyPose, SimTrack } from "../../sim/track";
import {
  SUB_RADIUS_M,
  arrival,
  placeSights,
  sightInView,
  sightSolids,
  sightStop,
  siteFor,
  stepSub,
  subAt,
  subOverlapM,
  subWorld,
  wreckLie,
  type PlacedSight,
  type SubState,
  type V3,
} from "..";

/** Her whole on the lake's floor, turned `yaw`. */
function onFloor(yaw: number, floorM = winterhaven.seaDepthM): SimTrack {
  const body: BodyPose = {
    part: "whole",
    x: -14,
    y: 5,
    z: -floorM,
    pitch: 0,
    roll: 0,
    yaw,
  };
  return {
    frames: [
      {
        t: 256,
        realT: 256,
        bodies: [body],
        water: [],
        waterAboardT: 0,
        trimDeg: 0,
        listDeg: 0,
        power: 0,
        groundedParts: ["whole"],
      },
    ],
    events: [],
    outcome: "sank",
    sankAtT: 231,
    brokeAtT: null,
    breakX: null,
    endT: 256,
  };
}

const site = siteFor("winterhaven", winterhaven.seaDepthM);
const place = (yaw: number) => {
  const lie = wreckLie(onFloor(yaw), winterhaven);
  return { lie, placed: placeSights(site.sights, lie, winterhaven) };
};
const named = (placed: PlacedSight[], id: string) => {
  const p = placed.find((x) => x.sight.id === id);
  if (!p) throw new Error(`no ${id}`);
  return p;
};
const flat = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe("the lake's other sights", () => {
  it("are a bus, a car, a helicopter and buoy 9, and only in this lake", () => {
    expect(site.sights?.map((s) => s.id).sort()).toEqual([
      "buoy-9",
      "bus",
      "car",
      "helicopter",
    ]);
    expect(siteFor("titanic", 3800).sights).toBeUndefined();
  });

  it("says the real lake has them and that the places are ours", () => {
    for (const id of ["bus", "car", "helicopter"])
      expect(site.sights?.find((s) => s.id === id)?.line).toMatch(/real lake/);
    expect(site.intro).toMatch(/We guessed where to park them/);
  });

  it.each([0, 0.4, 2, -2.5])(
    "stand on the floor clear of her and of the arrival (heading %s)",
    (yaw) => {
      const { lie, placed } = place(yaw);
      const world = subWorld(lie, winterhaven);
      const a = arrival(lie, winterhaven, site.water.visibilityM);
      for (const p of placed) {
        if (p.sight.look === "buoy") continue;
        expect(p.pos[2]).toBeCloseTo(-winterhaven.seaDepthM, 5);
        expect(subOverlapM([...p.pos], world.pieces)).toBe(0);
        expect(flat(p.pos, a.to)).toBeGreaterThan(
          p.sight.long / 2 + SUB_RADIUS_M
        );
      }
    }
  );

  it("floats buoy 9 over her, its line tied to her deck", () => {
    const { placed } = place(0.4);
    const buoy = named(placed, "buoy-9");
    expect(buoy.pos[2]).toBe(0);
    expect(buoy.tiedTo![2]).toBeGreaterThan(-winterhaven.seaDepthM + 1);
    expect(flat(buoy.pos, buoy.tiedTo!)).toBeLessThan(3);
  });

  it("keeps buoy 9 for the yacht: a guest has no buoy", () => {
    const titanic = getShip("titanic");
    const lie = wreckLie(onFloor(0, 160), titanic);
    const ids = placeSights(site.sights, lie, titanic).map((p) => p.sight.id);
    expect(ids).not.toContain("buoy-9");
    expect(ids).toContain("bus");
  });

  it("has each one in view from where Go takes the sub", () => {
    const { lie, placed } = place(0.4);
    const world = subWorld(lie, winterhaven);
    for (const p of placed) {
      const stop = sightStop(p, lie.centre);
      expect(subOverlapM(stop.to, world.pieces)).toBe(0);
      expect(
        sightInView(stop.to, stop.yaw, stop.pitch, placed, 20)?.sight.id
      ).toBe(p.sight.id);
      // Looking the other way, nothing is said about it.
      expect(sightInView(stop.to, stop.yaw + Math.PI, 0, [p], 20)).toBeNull();
    }
  });
});

describe("the sub by the bus", () => {
  const { lie, placed } = place(0);
  const bus = named(placed, "bus");
  const world = { ...subWorld(lie, winterhaven), solids: sightSolids(placed) };
  const ahead = { forward: 1, strafe: 0, rise: 0, lookDx: 0, lookDy: 0 };
  const run = (from: SubState, input: typeof ahead, seconds: number) => {
    let s = from;
    let bumps = 0;
    for (let t = 0; t < seconds; t += 1 / 30) {
      const r = stepSub(s, input, 1 / 30, world, t);
      s = r.state;
      if (r.bumped) bumps += 1;
    }
    return { s, bumps };
  };

  it("bumps into its side and stops there", () => {
    const stop = sightStop(bus, lie.centre);
    const { s, bumps } = run(subAt(stop.to, stop.yaw, 0), ahead, 20);
    const off = Math.hypot(s.x - bus.pos[0], s.y - bus.pos[1]);
    expect(bumps).toBeGreaterThanOrEqual(1);
    expect(off).toBeGreaterThan(bus.sight.wide / 2 + SUB_RADIUS_M - 0.2);
    expect(off).toBeLessThan(bus.sight.long);
  });

  it("goes over it from above", () => {
    const top = bus.pos[2] + bus.sight.high + SUB_RADIUS_M + 0.2;
    const from = subAt([bus.pos[0], bus.pos[1] - 5, top], Math.PI / 2, 0);
    const { s, bumps } = run(from, ahead, 10);
    expect(bumps).toBe(0);
    expect(s.y).toBeGreaterThan(bus.pos[1] + 3);
  });
});
