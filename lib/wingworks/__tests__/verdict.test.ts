import { placePart, removePart, type PlaneDesign } from "../build/design";
import type { PartId } from "../parts/types";
import { layout } from "../build/layout";
import { massProps } from "../sim/mass";
import { centreOfLift } from "../sim/aero";
import { FUEL_FULL, analyse, type VerdictKind } from "../sim/verdict";
import { steadiness } from "../sim/flight";
import {
  backwardsPropPlane,
  bigWingPlane,
  biplanePlane,
  deltaJetPlane,
  jetPlane,
  skidPlane,
  twinPropPlane,
  lopsidedPlane,
  noWheelsPlane,
  noWingsPlane,
  noseHeavyPlane,
  oneWingPlane,
  tailHeavyPlane,
  testPlane,
  tooHeavyPlane,
  wingTankPlane,
  floatPlane,
  rocketsOnlyPlane,
  oneBoosterPlane,
  wingsOffBalloonPlane,
  fiveBalloonPlane,
  oneFloatPlane,
  oneTipBalloonPlane,
  threeBalloonPlane,
} from "./fixtures";

function without(d: PlaneDesign, part: string): PlaneDesign {
  const p = d.parts.find((x) => x.part === part);
  if (!p) throw new Error(`no ${part}`);
  return removePart(d, p.uid, 2);
}

/** `part` on `socket` of the first `on` part, mirrored. */
function plus(
  d: PlaneDesign,
  part: PartId,
  on: PartId,
  socket: string
): PlaneDesign {
  const owner = d.parts.find((x) => x.part === on);
  if (!owner) throw new Error(`no ${on}`);
  let n = 0;
  const r = placePart(d, part, owner.uid, socket, {
    mirror: true,
    uid: () => `plus${d.parts.length}-${++n}`,
    now: 1,
  });
  if (!r.ok) throw new Error(`${part} on ${socket}: ${r.reason}`);
  return r.design;
}

/** Forward push over weight, from the thrust arrows. */
function pushShare(d: PlaneDesign): number {
  return analyse(d).markers.thrust.reduce((a, t) => a + t.size * t.dir.x, 0);
}

const kindOf = (d: PlaneDesign): VerdictKind => analyse(d).verdict.kind;

describe("verdict", () => {
  it("the starter plane is ready to fly", () => {
    const { verdict } = analyse(testPlane());
    expect(verdict).toEqual({ kind: "ready", good: true, canFly: true });
  });

  it("minus the propeller: nothing pushes it, and Fly is off", () => {
    const { verdict } = analyse(without(testPlane(), "propeller"));
    expect(verdict).toEqual({ kind: "no-push", good: false, canFly: false });
  });

  it("minus its tank: the engine has no fuel, and Fly is off", () => {
    const { verdict } = analyse(without(testPlane(), "tank-small"));
    expect(verdict).toEqual({ kind: "no-fuel", good: false, canFly: false });
  });

  it("an engine with no fuel comes before wings and wheels", () => {
    const bare = without(noWingsPlane(), "tank-small");
    expect(kindOf(without(bare, "propeller"))).toBe("no-push");
    expect(kindOf(bare)).toBe("no-fuel");
  });

  it("minus both wings: needs more wing", () => {
    expect(kindOf(noWingsPlane())).toBe("needs-wing");
    expect(kindOf(without(testPlane(), "wing-small"))).toBe("needs-wing");
    expect(analyse(noWingsPlane()).verdict).toMatchObject({
      good: false,
      canFly: true,
    });
  });

  it("a wing on one side only is lopsided, and too lopsided to fly", () => {
    expect(analyse(oneWingPlane()).verdict).toEqual({
      kind: "lopsided",
      good: false,
      canFly: true,
    });
  });

  it("a big wing and a small one is lopsided but still flies", () => {
    expect(analyse(lopsidedPlane()).verdict).toEqual({
      kind: "lopsided",
      good: true,
      canFly: true,
    });
  });

  it("tanks hung on the nose: nose heavy", () => {
    expect(kindOf(noseHeavyPlane())).toBe("nose-heavy");
  });

  it("a tank on the back of the tail: tail heavy", () => {
    expect(kindOf(tailHeavyPlane())).toBe("tail-heavy");
  });

  it("propeller reversed: engine backwards", () => {
    expect(analyse(backwardsPropPlane()).verdict).toEqual({
      kind: "engine-backwards",
      good: false,
      canFly: true,
    });
  });

  it("no wheels, and far too heavy", () => {
    expect(analyse(noWheelsPlane()).verdict).toMatchObject({
      kind: "no-wheels",
      good: false,
    });
    expect(analyse(tooHeavyPlane()).verdict).toMatchObject({
      kind: "too-heavy",
      good: false,
    });
  });

  it("bigger wings and wing tanks are still ready", () => {
    expect(kindOf(bigWingPlane())).toBe("ready");
    expect(kindOf(wingTankPlane())).toBe("ready");
  });

  it("parts hanging below the wheels drag on the runway: needs wheels", () => {
    const d = plus(testPlane(), "tail-cone", "wing-small", "under");
    expect(analyse(d).verdict).toEqual({
      kind: "no-wheels",
      good: false,
      canFly: true,
    });
  });

  it("a plane that gets off the ground is never called too heavy", () => {
    // Under a quarter of its weight in push, but the big wings (and a
    // second pair on their tips) lift it off the runway anyway.
    const d = plus(
      plus(bigWingPlane(), "wing-big", "wing-big", "tip"),
      "tank-small",
      "wing-big",
      "under"
    );
    expect(pushShare(d)).toBeLessThan(0.25);
    expect(analyse(d).verdict).toEqual({
      kind: "ready",
      good: true,
      canFly: true,
    });
  });

  it("a jet plane is ready", () => {
    expect(analyse(jetPlane()).verdict).toEqual({
      kind: "ready",
      good: true,
      canFly: true,
    });
  });

  it("a delta-wing jet is ready", () => {
    expect(analyse(deltaJetPlane()).verdict).toEqual({
      kind: "ready",
      good: true,
      canFly: true,
    });
  });

  it("a twin-engine plane is ready", () => {
    expect(analyse(twinPropPlane()).verdict).toEqual({
      kind: "ready",
      good: true,
      canFly: true,
    });
  });

  it("a biplane flies", () => {
    expect(analyse(biplanePlane()).verdict.good).toBe(true);
  });

  it("a skid is landing gear, and so are floats on land", () => {
    expect(analyse(skidPlane()).verdict).toMatchObject({ good: true });
    expect(kindOf(skidPlane())).not.toBe("no-wheels");
    // (A float under the starter would hit its propeller: the jet plane.)
    const floats = plus(
      without(jetPlane(), "wheels-small"),
      "floats",
      "cockpit",
      "bottom"
    );
    expect(analyse(floats).verdict).toMatchObject({ good: true });
    expect(kindOf(floats)).not.toBe("no-wheels");
  });

  it("a float plane slides off the runway into the air", () => {
    expect(analyse(floatPlane()).verdict).toMatchObject({
      kind: "ready",
      good: true,
    });
  });

  it("a balloon with no engine can fly: it rises", () => {
    const v = analyse(wingsOffBalloonPlane()).verdict;
    expect(v).toMatchObject({ good: true, canFly: true });
    expect(v.kind).not.toBe("no-push");
  });

  it("a balloon plane is judged by its balloons, not a tail's lift", () => {
    // Its balloon lifts it straight off: no roll, and no wings to balance.
    expect(analyse(wingsOffBalloonPlane()).verdict).toMatchObject({
      kind: "ready",
      good: true,
    });
    expect(analyse(threeBalloonPlane()).verdict.kind).toBe("ready");
  });

  it("five balloons and nothing else rise, with nothing to land on", () => {
    expect(analyse(fiveBalloonPlane()).verdict).toMatchObject({
      kind: "no-wheels",
      canFly: true,
    });
  });

  it("a balloon on one wing tip, or a float under one wing, is lopsided", () => {
    for (const d of [oneTipBalloonPlane(), oneFloatPlane()]) {
      expect(analyse(d).verdict).toMatchObject({
        kind: "lopsided",
        good: false,
        canFly: true,
      });
    }
  });

  it("boosters with no engine can fly: lit on the runway", () => {
    expect(analyse(rocketsOnlyPlane()).verdict).toMatchObject({
      good: true,
      canFly: true,
    });
  });

  it("one booster pushing off to one side is lopsided; a pair is not", () => {
    // It swerves off the runway, then hops into the air off the grass: it
    // does get up (good, as the flight says), but lopsided, never ready.
    expect(analyse(oneBoosterPlane()).verdict).toMatchObject({
      kind: "lopsided",
      good: true,
    });
    expect(analyse(rocketsOnlyPlane()).verdict.kind).toBe("ready");
  });

  it("big fin steadies more than the small fin", () => {
    const yaw = (d: PlaneDesign) => {
      const parts = layout(d.parts);
      return steadiness(parts, massProps(parts, 200, 0)).yaw;
    };
    const big = yaw(deltaJetPlane("fin-big"));
    const small = yaw(deltaJetPlane("tail-fin"));
    expect(small).toBeGreaterThan(0);
    expect(big).toBeGreaterThan(1.5 * small);
  });

  it("the first problem in the order wins", () => {
    // No wings and no wheels: the wings come first.
    expect(kindOf(without(noWheelsPlane(), "wing-small"))).toBe("needs-wing");
    // No engine beats everything.
    expect(kindOf(without(noWingsPlane(), "propeller"))).toBe("no-push");
  });
});

describe("gauges", () => {
  const all = [
    testPlane(),
    noWingsPlane(),
    tooHeavyPlane(),
    bigWingPlane(),
    backwardsPropPlane(),
    without(testPlane(), "propeller"),
  ];

  it("are pictures: every bar is between 0 and 1", () => {
    for (const d of all) {
      for (const v of Object.values(analyse(d).gauges)) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it("move the way the build does", () => {
    const starter = analyse(testPlane()).gauges;
    const big = analyse(bigWingPlane()).gauges;
    const tanks = analyse(wingTankPlane()).gauges;
    const heavy = analyse(tooHeavyPlane()).gauges;
    expect(big.lift).toBeGreaterThan(starter.lift);
    expect(analyse(noWingsPlane()).gauges.lift).toBeLessThan(starter.lift);
    expect(tanks.fuel).toBeGreaterThan(starter.fuel);
    expect(tanks.weight).toBeGreaterThan(starter.weight);
    expect(heavy.weight).toBeGreaterThan(tanks.weight);
    expect(heavy.cargo).toBeGreaterThan(starter.cargo);
    // Heavier is slower; no engine is no speed.
    expect(heavy.speed).toBeLessThan(starter.speed);
    expect(starter.speed).toBeGreaterThan(0.4);
    expect(analyse(without(testPlane(), "propeller")).gauges.speed).toBe(0);
    expect(starter.cargo).toBeGreaterThan(0); // the cockpit's spare seat
  });
});

describe("a jet", () => {
  it("is faster and thirstier than the propeller, but the small tank lasts it 90 s", () => {
    const prop = analyse(testPlane()).gauges;
    const jet = analyse(jetPlane()).gauges;
    expect(jet.speed).toBeGreaterThan(prop.speed);
    // The fuel bar still says "add a big tank".
    expect(jet.fuel).toBeLessThan(prop.fuel / 2);
    expect(jet.fuel * FUEL_FULL).toBeGreaterThanOrEqual(90);
  });
});

describe("markers", () => {
  it("balance ball and lift centre come from the flight's own functions", () => {
    const d = testPlane();
    const parts = layout(d.parts);
    const mp = massProps(parts, 40, 0);
    const { markers } = analyse(d);
    expect(markers.com.x).toBeCloseTo(mp.com.x, 9);
    expect(markers.com.y).toBeCloseTo(mp.com.y, 9);
    expect(markers.com.z).toBeCloseTo(mp.com.z, 9);
    expect(markers.col).toEqual(centreOfLift(parts));
    expect(analyse(noWingsPlane()).markers.col).not.toBeNull();
    expect(analyse(without(noWingsPlane(), "tail-cone")).markers.col).toBe(
      null
    );
  });

  it("one thrust arrow per engine, the way it pushes", () => {
    const fwd = analyse(testPlane()).markers.thrust;
    expect(fwd).toHaveLength(1);
    expect(fwd[0].dir.x).toBeCloseTo(1, 9);
    expect(fwd[0].at.x).toBeGreaterThan(1);
    expect(fwd[0].size).toBeGreaterThan(0);
    const back = analyse(backwardsPropPlane()).markers.thrust;
    expect(back[0].dir.x).toBeCloseTo(-1, 9);
    expect(back[0].at.x).toBeLessThan(-1);
    expect(analyse(without(testPlane(), "propeller")).markers.thrust).toEqual(
      []
    );
  });

  it("the lift arrow grows with wing", () => {
    const small = analyse(testPlane()).markers.liftSize;
    const big = analyse(bigWingPlane()).markers.liftSize;
    expect(small).toBeGreaterThan(1);
    expect(big).toBeGreaterThan(small);
    expect(analyse(noWingsPlane()).markers.liftSize).toBe(0);
  });
});
