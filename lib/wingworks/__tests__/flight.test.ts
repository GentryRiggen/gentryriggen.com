import {
  add,
  len,
  qFromAxisAngle,
  qMul,
  qRotate,
  v3,
  type Vec3,
} from "../math";
import { layout, partBox } from "../build/layout";
import { engineThrust } from "../sim/aero";
import {
  STEP,
  TERRAIN_BEND,
  attitudeOf,
  createFlight,
  step,
  takeOff,
  touchSpeedLimit,
  type FlightEvent,
  type FlightInput,
  type FlightState,
} from "../sim/flight";
import type { PlaneDesign } from "../build/design";
import { HOME } from "../world/home";
import { WORLD } from "../world/archipelago";
import { starterPlane } from "../starter";
import { CARGO_UNIT_KG } from "../sim/mass";
import { onRunway, runwayFrame, startOn, type World } from "../world/world";
import {
  backwardsPropPlane,
  bigWheelsPlane,
  jetPlane,
  lopsidedPlane,
  noWheelsPlane,
  noWingsPlane,
  oneWingPlane,
  skidPlane,
  slowStartPlane,
  smallWingFreighterPlane,
  testPlane,
} from "./fixtures";

const D = Math.PI / 180;
const HANDS_OFF: FlightInput = { pitch: 0, roll: 0 };
const RW = HOME.runways[0];
const RW_END = RW.centre.x + RW.length / 2;
const RW_START = RW.centre.x - RW.length / 2;

function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

/** Run up to `seconds`; `until` may stop early. Returns every event. */
function fly(
  s: FlightState,
  seconds: number,
  input: (s: FlightState) => FlightInput = () => HANDS_OFF,
  each?: (s: FlightState, ev: FlightEvent[]) => boolean | void
): FlightEvent[] {
  const all: FlightEvent[] = [];
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) {
    const ev = step(s, input(s), HOME);
    all.push(...ev);
    if (each && each(s, ev) === true) break;
  }
  return all;
}

/** A plane already in the air: level, flying along `heading`. */
function launch(
  design: PlaneDesign,
  at: Vec3,
  speed: number,
  heading: number,
  climb = 0
): FlightState {
  const s = createFlight(design, HOME);
  const turned = createFlight(design, {
    ...HOME,
    spawn: { ...HOME.spawn, heading },
  });
  s.rot = turned.rot;
  s.pos = at;
  s.vel = v3(speed * Math.cos(heading), climb, speed * Math.sin(heading));
  s.phase = "flying";
  s.airborneOnce = true;
  s.onGround = false;
  return s;
}

/** The starter, hands off from the spawn until `after` s past liftoff. */
function cruising(after: number): FlightState {
  const s = createFlight(testPlane(), HOME);
  let lifted = -1;
  fly(s, 60, undefined, (st, ev) => {
    if (ev.some((e) => e.type === "liftoff")) lifted = st.t;
    return lifted >= 0 && st.t - lifted >= after;
  });
  expect(lifted).toBeGreaterThanOrEqual(0);
  return s;
}

const fwdSpeed = (s: FlightState) => {
  const f = attitudeOf(s.rot).fwd;
  return s.vel.x * f.x + s.vel.y * f.y + s.vel.z * f.z;
};

describe("flight step", () => {
  it("is deterministic", () => {
    const run = () => {
      const s = createFlight(testPlane(), HOME);
      const r = lcg(7);
      let inp = HANDS_OFF;
      let changes = 0;
      fly(s, 1200 * STEP, (st) => {
        // New random input every half second, from the first step on.
        if (Math.round(st.t / STEP) % 30 === 0) {
          inp = { pitch: r() * 2 - 1, roll: r() * 2 - 1 };
          changes++;
        }
        return inp;
      });
      return { s, changes };
    };
    const a = run();
    const b = run();
    expect(a.changes).toBe(40);
    for (const k of ["pos", "vel", "omega"] as const)
      for (const c of ["x", "y", "z"] as const)
        expect(a.s[k][c]).toBe(b.s[k][c]);
    for (const c of ["x", "y", "z", "w"] as const)
      expect(a.s.rot[c]).toBe(b.s.rot[c]);
    expect(a.s.trim).toBe(b.s.trim);
  });

  it("starts still on the runway, wheels down, full tanks", () => {
    const s = createFlight(testPlane(), HOME);
    expect(s.phase).toBe("rolling");
    expect(s.fuel).toBe(s.fuelMax);
    expect(s.fuelMax).toBeGreaterThan(0);
    // Sitting on its wheels it barely moves in a second with no engine.
    s.fuel = 0;
    fly(s, 1);
    expect(
      Math.abs(s.pos.y - createFlight(testPlane(), HOME).pos.y)
    ).toBeLessThan(0.2);
    expect(len(s.vel)).toBeLessThan(0.5);
  });

  it("takes off hands off before the runway ends", () => {
    const s = createFlight(testPlane(), HOME);
    let liftX = NaN;
    let liftV = NaN;
    fly(s, 30, undefined, (st, ev) => {
      if (ev.some((e) => e.type === "liftoff")) {
        liftX = st.pos.x;
        liftV = len(st.vel);
      }
    });
    expect(liftX).toBeLessThan(RW_END);
    // A gentle trainer: off in 150-300 m at about 25-30 m/s.
    expect(liftX - HOME.spawn.pos.x).toBeGreaterThan(150);
    expect(liftX - HOME.spawn.pos.x).toBeLessThan(300);
    expect(liftV).toBeGreaterThan(24);
    expect(liftV).toBeLessThan(30);
    expect(s.airborneOnce).toBe(true);
    expect(s.phase).toBe("flying");
  });

  it("flies steady hands off for a minute after liftoff", () => {
    const s = cruising(0);
    let worstBank = 0;
    let lowest = Infinity;
    fly(s, 60, undefined, (st) => {
      worstBank = Math.max(worstBank, Math.abs(attitudeOf(st.rot).bank));
      lowest = Math.min(lowest, st.pos.y);
    });
    expect(worstBank).toBeLessThanOrEqual(60 * D + 1e-6);
    expect(lowest).toBeGreaterThan(0);
    expect(s.phase).toBe("flying");
    // Settles to a trainer's cruise.
    fly(s, 30);
    expect(len(s.vel)).toBeGreaterThan(40);
    expect(len(s.vel)).toBeLessThan(55);
  });

  it("turns with full roll", () => {
    const s = cruising(20);
    const h0 = attitudeOf(s.rot).heading;
    let turned = 0;
    let prev = h0;
    fly(
      s,
      5,
      () => ({ pitch: 0, roll: 1 }),
      (st) => {
        const h = attitudeOf(st.rot).heading;
        let d = h - prev;
        if (d > Math.PI) d -= 2 * Math.PI;
        if (d < -Math.PI) d += 2 * Math.PI;
        turned += d;
        prev = h;
      }
    );
    expect(turned).toBeGreaterThan(45 * D);
  });

  it("a plane with no wings never lifts off and is stuck by 8 s", () => {
    const s = createFlight(noWingsPlane(), HOME);
    let stuckAt = NaN;
    const ev = fly(s, 12, undefined, (st, e) => {
      if (e.some((x) => x.type === "stuck")) stuckAt = st.t;
    });
    expect(ev.some((e) => e.type === "liftoff")).toBe(false);
    expect(stuckAt).toBeLessThanOrEqual(8);
    expect(ev.filter((e) => e.type === "stuck")).toHaveLength(1);
    expect(s.phase).toBe("stuck");
    expect(s.airborneOnce).toBe(false);
  });

  it("a propeller on backwards rolls the plane backwards and gets stuck", () => {
    const s = createFlight(backwardsPropPlane(), HOME);
    let slowest = 0;
    const ev = fly(s, 10, undefined, (st) => {
      slowest = Math.min(slowest, fwdSpeed(st));
    });
    expect(slowest).toBeLessThan(-1);
    expect(ev.some((e) => e.type === "stuck")).toBe(true);
    expect(ev.some((e) => e.type === "liftoff")).toBe(false);
  });

  it("a plane with no wheels sits on its belly, slides and gets stuck", () => {
    const s = createFlight(noWheelsPlane(), HOME);
    const ev = fly(s, 10);
    expect(ev.some((e) => e.type === "stuck")).toBe(true);
    expect(Number.isFinite(s.pos.x + s.pos.y + s.pos.z)).toBe(true);
    expect(len(s.omega)).toBeLessThan(1);
    expect(s.pos.y).toBeGreaterThan(RW.centre.y - 0.1);
  });

  describe("one wing", () => {
    const airborne = () => launch(oneWingPlane(), v3(1200, 400, 0), 45, 0);
    const bankOf = (s: FlightState) => attitudeOf(s.rot).bank;

    it("hands off, rolls away to the bank clamp and spirals down", () => {
      const s = airborne();
      let worst = 0;
      fly(s, 30, undefined, (st) => {
        worst = Math.max(worst, Math.abs(bankOf(st)));
      });
      expect(worst).toBeGreaterThan(55 * D);
      expect(worst).toBeLessThanOrEqual(60 * D + 1e-6);
      expect(s.pos.y).toBeLessThan(400 - 100);
    });

    it("still answers the finger: full roll each way banks it differently", () => {
      const right = airborne();
      fly(right, 5, () => ({ pitch: 0, roll: 1 }));
      const left = airborne();
      fly(left, 5, () => ({ pitch: 0, roll: -1 }));
      expect(bankOf(right) - bankOf(left)).toBeGreaterThan(30 * D);
    });

    it("held level against the pull, it flies on", () => {
      const s = airborne();
      fly(s, 30, (st) => ({
        pitch: 0,
        roll: Math.max(-1, Math.min(1, -3 * bankOf(st))),
      }));
      expect(s.pos.y).toBeGreaterThan(400 - 150);
      expect(Math.abs(bankOf(s))).toBeLessThan(30 * D);
    });
  });

  describe("mildly lopsided (big wing right, small left)", () => {
    const airborne = () => launch(lopsidedPlane(), v3(-1500, 400, 0), 43, 0);

    it("hands off, drifts into a bank", () => {
      const s = airborne();
      let worst = 0;
      fly(s, 10, undefined, (st) => {
        worst = Math.max(worst, Math.abs(attitudeOf(st.rot).bank));
      });
      expect(worst).toBeGreaterThan(5 * D);
    });

    it("still turns both ways with the finger", () => {
      const turn = (roll: number) => {
        const s = airborne();
        const h0 = attitudeOf(s.rot).heading;
        fly(s, 8, () => ({ pitch: 0, roll }));
        return attitudeOf(s.rot).heading - h0;
      };
      expect(turn(1)).toBeGreaterThan(20 * D);
      expect(turn(-1)).toBeLessThan(-20 * D);
    });
  });

  it("lopsided planes roll straight down the runway (nose-wheel steering)", () => {
    for (const design of [oneWingPlane(), lopsidedPlane()]) {
      const s = createFlight(design, HOME);
      // Off either side (a plane that can't lift off may still roll a
      // little past the far end before it is stuck).
      let offSide = 0;
      fly(s, 45, undefined, (st) => {
        if (st.airborneOnce || st.phase === "stuck") return true;
        const c = st.pos;
        if (Math.abs(runwayFrame(RW, c.x, c.z).v) > RW.width / 2) offSide++;
      });
      expect(offSide).toBe(0);
    }
  });

  it("lands hands off from a lined-up approach", () => {
    const x = RW_START - 400;
    // Coming down gently, as a player lining up would be.
    const s = launch(testPlane(), v3(x, RW.centre.y + 40, 0), 30, 0, -2);
    let sink = NaN;
    let touchT = NaN;
    let landedT = NaN;
    const ev = fly(s, 40, undefined, (st, e) => {
      for (const x of e) {
        if (x.type === "touchdown") {
          sink = x.speed;
          touchT = st.t;
        }
        if (x.type === "landed") landedT = st.t;
      }
      return !Number.isNaN(landedT);
    });
    expect(touchT).toBeLessThan(landedT);
    expect(sink).toBeLessThanOrEqual(3.5);
    expect(landedT).toBeLessThanOrEqual(40);
    expect(ev.find((e) => e.type === "landed")).toEqual({
      type: "landed",
      runway: RW.id,
      where: "runway",
    });
    expect(s.phase).toBe("landed");
    expect(s.fuel).toBe(s.fuelMax);
    // And off again.
    s.fuel = 3;
    takeOff(s, HOME);
    expect(s.phase).toBe("rolling");
    expect(s.groundTime).toBe(0);
    expect(s.fuel).toBe(s.fuelMax);
    // Lined up again at the runway's start, facing along it.
    expect(s.pos.x).toBeCloseTo(RW_START + 15, 0);
    expect(Math.abs(attitudeOf(s.rot).heading)).toBeLessThan(1e-6);
    const again = fly(s, 30, undefined, (st, e) =>
      e.some((x) => x.type === "liftoff")
    );
    expect(again.some((e) => e.type === "liftoff")).toBe(true);
    expect(again.some((e) => e.type === "stuck")).toBe(false);
  });

  it("the touchdown limit grows with the stall only for a high stall", () => {
    // A low stall (the starter's, a big wing's): the old 35 m/s.
    for (const stall of [0, 10, 15, 19])
      expect(touchSpeedLimit(stall)).toBe(35);
    // A high stall: a little over its approach speed (1.4 times the stall).
    expect(touchSpeedLimit(25)).toBeCloseTo(1.4 * 25 + 8, 9);
    expect(touchSpeedLimit(25)).toBeGreaterThan(35);
    // No wings at all: never more than the old limit.
    expect(touchSpeedLimit(Infinity)).toBe(35);
  });

  it("a high-stall plane meeting the runway at 38 m/s touches down", () => {
    // Small wings carrying three propellers, two cargo boxes and the big
    // tank: its stall is high, and it comes down faster than 35 m/s.
    const s = launch(
      smallWingFreighterPlane(),
      v3(RW.centre.x - 200, RW.centre.y + 1.5, 0),
      38,
      0,
      -0.8
    );
    let touched = false;
    fly(s, 4, undefined, (_st, e) => {
      if (e.some((x) => x.type === "touchdown")) touched = true;
      return touched;
    });
    expect(touched).toBe(true);
    expect(s.phase).toBe("rolling");
  });

  it("never lands by itself when flying level past the runway", () => {
    for (const [height, heading, x] of [
      [60, 0, RW_START - 500],
      [100, 0, RW_START - 500],
      [60, Math.PI, RW_END + 500],
    ]) {
      const s = launch(
        testPlane(),
        v3(x, RW.centre.y + height, 0),
        42,
        heading
      );
      let slowest = Infinity;
      const ev = fly(s, 30, undefined, (st) => {
        expect(st.approach).toBeNull();
        slowest = Math.min(slowest, len(st.vel));
      });
      expect(ev.some((e) => e.type === "touchdown")).toBe(false);
      expect(s.phase).toBe("flying");
      expect(s.throttle).toBe(1);
      expect(slowest).toBeGreaterThan(35);
      expect(s.pos.y).toBeGreaterThan(RW.centre.y + height - 10);
    }
  });

  it("a stalled plane falling almost straight down gets its nose pushed down", () => {
    // Nose 15 degrees up, falling at 12 m/s with hardly any speed along
    // the ground, the finger still pulling up: no balloons carry it, so it
    // is flying (not floating) and the stall nose-down wins.
    const s = createFlight(testPlane(), HOME);
    s.pos = v3(0, 400, 0);
    s.rot = qFromAxisAngle(v3(0, 0, 1), 15 * D);
    s.vel = v3(3, -12, 0);
    s.phase = "flying";
    s.airborneOnce = true;
    s.onGround = false;
    for (let i = 0; i < 60; i++) step(s, { pitch: 1, roll: 0 }, HOME);
    expect(attitudeOf(s.rot).pitch).toBeLessThan(0);
  });

  it("runs out of fuel within 6 minutes, says so once, then glides", () => {
    const s = createFlight(testPlane(), HOME);
    let outAt = NaN;
    const ev = fly(s, 6 * 60, undefined, (st, e) => {
      if (e.some((x) => x.type === "fuel-out")) outAt = st.t;
      return !Number.isNaN(outAt);
    });
    expect(outAt).toBeLessThanOrEqual(6 * 60);
    expect(s.fuel).toBe(0);
    let sumVy = 0;
    let n = 0;
    const later = fly(s, 20, undefined, (st) => {
      sumVy += st.vel.y;
      n++;
      return st.onGround;
    });
    expect([...ev, ...later].filter((e) => e.type === "fuel-out")).toHaveLength(
      1
    );
    expect(sumVy / n).toBeLessThan(0);
    expect(s.throttle).toBe(0);
  });

  it("turns back toward the middle after flying out of bounds", () => {
    const r = HOME.bounds.radius;
    const s = launch(testPlane(), v3(r - 150, 300, 0), 45, 0);
    let outAt = NaN;
    let backAt = NaN;
    const ev = fly(s, 60, undefined, (st, e) => {
      if (e.some((x) => x.type === "bounds")) outAt = st.t;
      if (!Number.isNaN(outAt)) {
        const f = attitudeOf(st.rot).fwd;
        const c = st.pos;
        if (f.x * -c.x + f.z * -c.z > 0) {
          backAt = st.t;
          return true;
        }
      }
    });
    expect(outAt).toBeGreaterThan(0);
    expect(backAt - outAt).toBeLessThanOrEqual(30);
    expect(ev.filter((e) => e.type === "bounds")).toHaveLength(1);
  });

  it("never goes below the terrain, and stays finite, in a random flight", () => {
    const s = createFlight(testPlane(), HOME);
    const r = lcg(20261220);
    let inp = HANDS_OFF;
    let worst = Infinity;
    let finite = true;
    fly(
      s,
      120,
      (st) => {
        if (Math.round(st.t / STEP) % 30 === 0)
          inp = { pitch: r() * 2 - 1, roll: r() * 2 - 1 };
        return inp;
      },
      (st) => {
        worst = Math.min(worst, st.pos.y - HOME.heightAt(st.pos.x, st.pos.z));
        for (const v of [st.pos, st.vel, st.omega])
          finite = finite && Number.isFinite(v.x + v.y + v.z);
        finite =
          finite && Number.isFinite(st.rot.x + st.rot.y + st.rot.z + st.rot.w);
      }
    );
    expect(finite).toBe(true);
    expect(worst).toBeGreaterThanOrEqual(-0.1 - 1e-9);
  });

  it("survives nonsense input", () => {
    const s = createFlight(testPlane(), HOME);
    fly(s, 3, () => ({ pitch: NaN, roll: Infinity }));
    expect(Number.isFinite(s.pos.x + s.vel.x + s.omega.x)).toBe(true);
  });

  describe("a lopsided plane gives up within a few seconds", () => {
    /** Hands off from the spawn: when it lifts off or is stuck, s. */
    const outcome = (design: PlaneDesign) => {
      const s = createFlight(design, HOME);
      let end = "";
      fly(s, 45, undefined, (st, ev) => {
        if (ev.some((e) => e.type === "liftoff")) end = "liftoff";
        if (ev.some((e) => e.type === "stuck")) end = "stuck";
        return end !== "";
      });
      return { end, t: s.t };
    };

    it("one wing (the build that used to roll 23 s) is stuck by 8 s", () => {
      const r = outcome(oneWingPlane());
      expect(r.end).toBe("stuck");
      expect(r.t).toBeLessThanOrEqual(8);
    });

    it("the starter still lifts off", () => {
      expect(outcome(testPlane()).end).toBe("liftoff");
    });

    it("a plane that is merely slow to get going still lifts off", () => {
      const r = outcome(slowStartPlane());
      expect(r.end).toBe("liftoff");
      // Slower than the starter: it really is slow to get going.
      expect(r.t).toBeGreaterThan(outcome(testPlane()).t);
    });
  });

  describe("the new gear and engines", () => {
    /**
     * Speed lost in 1 s coasting at 10 m/s along +x with the engine off,
     * rolling on the ground at (x, z).
     */
    const coastLoss = (design: PlaneDesign, x: number, z: number) => {
      const s = createFlight(design, HOME);
      const ground = HOME.heightAt(x, z);
      s.pos = v3(x, s.pos.y - RW.centre.y + ground, z);
      s.vel = v3(10, 0, 0);
      s.fuel = 0;
      // Let it settle onto its gear first.
      fly(s, 0.5);
      const before = fwdSpeed(s);
      fly(s, 1);
      return before - fwdSpeed(s);
    };
    // Flat grass on the shore past the runway's east end.
    const GRASS = { x: 600, z: -20 };

    it("big wheels roll on grass like a runway", () => {
      const h = HOME.heightAt(GRASS.x, GRASS.z);
      for (let dx = 0; dx <= 30; dx += 3)
        expect(Math.abs(HOME.heightAt(GRASS.x + dx, GRASS.z) - h)).toBeLessThan(
          0.01
        );
      expect(onRunway(HOME, GRASS.x, GRASS.z)).toBeNull();
      const smallGrass = coastLoss(testPlane(), GRASS.x, GRASS.z);
      const smallRunway = coastLoss(testPlane(), RW.centre.x, 0);
      const bigGrass = coastLoss(bigWheelsPlane(), GRASS.x, GRASS.z);
      const bigRunway = coastLoss(bigWheelsPlane(), RW.centre.x, 0);
      // Small wheels drag in the grass; big ones roll as on the runway.
      expect(smallGrass).toBeGreaterThan(2 * smallRunway);
      expect(bigGrass).toBeLessThan(1.25 * bigRunway);
      expect(bigGrass).toBeLessThan(0.5 * smallGrass);
    });

    it("a skid plane slides but lands", () => {
      const x = RW_START - 400;
      const s = launch(skidPlane(), v3(x, RW.centre.y + 40, 0), 30, 0, -2);
      let touchT = NaN;
      let landedT = NaN;
      let touchX = NaN;
      fly(s, 50, undefined, (st, e) => {
        for (const x of e) {
          if (x.type === "touchdown") {
            touchT = st.t;
            touchX = st.pos.x;
          }
          if (x.type === "landed") landedT = st.t;
        }
        return st.phase !== "flying" && st.phase !== "rolling";
      });
      expect(touchT).toBeLessThan(landedT);
      expect(s.phase).toBe("landed");
      // It slides: a longer rollout than the starter's braked wheels.
      const w = launch(testPlane(), v3(x, RW.centre.y + 40, 0), 30, 0, -2);
      let wheelTouchX = NaN;
      fly(w, 50, undefined, (st, e) => {
        if (e.some((x) => x.type === "touchdown")) wheelTouchX = st.pos.x;
        return st.phase === "landed";
      });
      expect(w.phase).toBe("landed");
      expect(s.pos.x - touchX).toBeGreaterThan(w.pos.x - wheelTouchX);
    });

    it("a skid plane takes off too", () => {
      const s = createFlight(skidPlane(), HOME);
      const ev = fly(s, 45, undefined, (_, e) =>
        e.some((x) => x.type === "liftoff" || x.type === "stuck")
      );
      expect(ev.map((e) => e.type)).toContain("liftoff");
    });

    it("a jet's push does not fall off with speed", () => {
      const jet = layout(jetPlane().parts).find((p) => p.def.id === "jet")!;
      const e = jet.def.engine!;
      expect(e.kind).toBe("jet");
      expect(engineThrust(e, jet, 80, 1).x).toBeCloseTo(
        engineThrust(e, jet, 0, 1).x,
        6
      );
      expect(engineThrust(e, jet, 0, 1).x).toBeCloseTo(e.thrust, 6);
    });
  });

  describe("the sea", () => {
    // Open water east of the island.
    const SEA = v3(1300, 0, 0);
    const corners = (s: FlightState): (Vec3 & { group: string })[] => {
      const out: (Vec3 & { group: string })[] = [];
      for (const p of s.parts) {
        const b = partBox(p);
        for (const sx of [-1, 1])
          for (const sy of [-1, 1])
            for (const sz of [-1, 1]) {
              const local = add(
                b.centre,
                qRotate(b.rot, v3(sx * b.half.x, sy * b.half.y, sz * b.half.z))
              );
              const w = add(s.pos, qRotate(s.rot, local));
              out.push({ ...w, group: p.def.group });
            }
      }
      return out;
    };
    /** Moves the plane up or down so its lowest corner is `depth` under. */
    const dip = (s: FlightState, depth: number) => {
      const low = Math.min(...corners(s).map((c) => c.y));
      s.pos = v3(s.pos.x, s.pos.y - low - depth + HOME.seaLevel, s.pos.z);
    };

    it("skimming the sea slows the plane but flies on", () => {
      expect(HOME.heightAt(SEA.x, SEA.z)).toBeLessThan(-2);
      const s = launch(testPlane(), v3(SEA.x, 5, SEA.z), 30, 0);
      // Right wing down 35 degrees: its tip is the lowest corner.
      s.rot = qMul(s.rot, qFromAxisAngle(v3(1, 0, 0), 35 * D));
      dip(s, 0.1);
      const lowest = corners(s).reduce((a, b) => (b.y < a.y ? b : a));
      expect(lowest.group).toBe("wings");
      const before = len(s.vel);
      const ev = step(s, HANDS_OFF, HOME);
      expect(ev.map((e) => e.type)).not.toContain("splash");
      expect(ev.map((e) => e.type)).not.toContain("crash");
      expect(s.phase).toBe("flying");
      expect(len(s.vel)).toBeLessThan(before);
      expect(s.parts).toHaveLength(
        createFlight(testPlane(), HOME).parts.length
      );
    });

    it("a wing tip brushing the sea in a pull-up flies back into clean air", () => {
      const s = launch(testPlane(), v3(SEA.x, 5, SEA.z), 30, 0);
      s.rot = qMul(s.rot, qFromAxisAngle(v3(1, 0, 0), 35 * D));
      dip(s, 0.1);
      let touching = 0;
      const ev = fly(
        s,
        4,
        () => ({ pitch: 1, roll: 0 }),
        (st) => {
          if (st.onGround) touching += STEP;
        }
      );
      expect(ev.map((e) => e.type)).not.toContain("splash");
      expect(s.phase).toBe("flying");
      expect(s.onGround).toBe(false);
      expect(Math.min(...corners(s).map((c) => c.y))).toBeGreaterThan(
        HOME.seaLevel + 1
      );
      expect(touching).toBeLessThan(1);
    });

    it("a gentle ditch without floats splashes within 3 s of touching", () => {
      // 30 m/s, sinking 1 m/s from 2.5 m up: gliding with empty tanks, or
      // the engine on and the finger pushing gently down.
      const ditch = (glide: boolean) => {
        const s = launch(testPlane(), v3(SEA.x, 0, SEA.z), 30, 0, -1);
        dip(s, -2.5);
        if (glide) s.fuel = 0;
        const input = () => ({ pitch: glide ? 0 : -0.3, roll: 0 });
        let touched = NaN;
        let splashed = NaN;
        fly(s, 30, input, (st, ev) => {
          if (st.onGround && Number.isNaN(touched)) touched = st.t;
          if (ev.some((e) => e.type === "splash")) splashed = st.t;
          return st.phase === "crashed";
        });
        expect(touched).toBeGreaterThan(0);
        expect(splashed - touched).toBeLessThanOrEqual(3);
        expect(s.phase).toBe("crashed");
      };
      ditch(true);
      ditch(false);
    });

    // A beach sloping gently down into the sea toward +z, the water's edge
    // along the plane's line: the right wheels run in the water, the left
    // ones on the sand.
    const beach: World = {
      ...HOME,
      heightAt: (_x, z) => HOME.seaLevel - 0.1 * z,
      runways: [],
      spawn: { ...HOME.spawn, pos: v3(0, 0, 0), heading: 0 },
    };
    const wetAndDry = (s: FlightState): boolean => {
      const gear = corners(s).filter((c) => c.group === "gear");
      return (
        gear.some((c) => c.z > 0.1 && c.y < HOME.seaLevel + 0.01) &&
        gear.some((c) => c.z < -0.1 && c.y < beach.heightAt(c.x, c.z) + 0.01)
      );
    };

    it("rolling along a beach with one wheel in the sea does not splash", () => {
      const s = createFlight(testPlane(), beach);
      s.vel = v3(8, 0, 0);
      const types: string[] = [];
      let seaAndLand = 0;
      // (Left alone, the water's drag on the right wheels slowly turns it
      // into the sea, where it does sink: 1.5 s is before that.)
      for (let i = 0; i < 1.5 / STEP; i++) {
        types.push(...step(s, HANDS_OFF, beach).map((e) => e.type));
        if (wetAndDry(s)) seaAndLand++;
      }
      // It really did roll with a wheel in the sea, slower than its stall,
      // and for longer than a ditch takes to sink.
      expect(seaAndLand * STEP).toBeGreaterThan(1.2);
      expect(types).not.toContain("splash");
      expect(types).not.toContain("crash");
      expect(s.phase).toBe("rolling");
    });

    it("braking to a stop at a beach with one wheel in the sea does not splash", () => {
      const s = createFlight(testPlane(), beach);
      s.vel = v3(4, 0, 0);
      s.braking = true;
      const types: string[] = [];
      for (let i = 0; i < 4 / STEP; i++)
        types.push(...step(s, HANDS_OFF, beach).map((e) => e.type));
      // Stopped, slower than a plane resting in the sea sinks at, half in
      // the water.
      expect(len(s.vel)).toBeLessThan(0.5);
      expect(wetAndDry(s)).toBe(true);
      expect(types).not.toContain("splash");
      expect(types).not.toContain("crash");
    });

    it("a plane that comes to rest in the sea without floats splashes", () => {
      const s = launch(testPlane(), v3(SEA.x, 5, SEA.z), 0, 0);
      dip(s, 0.05);
      const ev = fly(s, 5, undefined, (st) => st.phase === "crashed");
      expect(ev.filter((e) => e.type === "splash")).toHaveLength(1);
      expect(ev.filter((e) => e.type === "crash")).toEqual([
        { type: "crash", cause: "water" },
      ]);
    });
  });

  it("the ground check's terrain bend covers the home island", () => {
    const r = lcg(12345);
    let worst = 0;
    for (let i = 0; i < 40000; i++) {
      const cx = (r() * 2 - 1) * 900;
      const cz = (r() * 2 - 1) * 900;
      const h = HOME.heightAt(cx, cz);
      const gx = (HOME.heightAt(cx + 0.5, cz) - h) / 0.5;
      const gz = (HOME.heightAt(cx, cz + 0.5) - h) / 0.5;
      const a = r() * Math.PI * 2;
      const d = 0.5 + r() * 6;
      const dx = d * Math.cos(a);
      const dz = d * Math.sin(a);
      const above = HOME.heightAt(cx + dx, cz + dz) - h - gx * dx - gz * dz;
      worst = Math.max(worst, above / (d * d));
    }
    expect(worst).toBeLessThan(TERRAIN_BEND);
  });
});

describe("starting anywhere, loaded", () => {
  it("starts on the palm runway", () => {
    const d = starterPlane("s", 1);
    const s = createFlight(d, WORLD, { start: startOn(WORLD, "palm", 1) });
    expect(onRunway(WORLD, s.pos.x, s.pos.z)?.id).toBe("palm");
    expect(s.phase).toBe("rolling");
  });

  it("starts loaded", () => {
    const d = starterPlane("s", 1);
    const empty = createFlight(d, WORLD);
    const s = createFlight(d, WORLD, { cargoUnits: 1 });
    expect(s.cargoKg).toBe(CARGO_UNIT_KG);
    expect(s.mp.mass).toBeCloseTo(empty.mp.mass + CARGO_UNIT_KG, 6);
    // More than the holds take is clamped to what they take.
    expect(createFlight(d, WORLD, { cargoUnits: 5 }).cargoKg).toBe(
      CARGO_UNIT_KG
    );
  });

  it("takeOff keeps the cargo", () => {
    const d = starterPlane("s", 1);
    const s = createFlight(d, WORLD, { cargoUnits: 1 });
    s.phase = "landed";
    s.fuel = 3;
    takeOff(s, WORLD);
    expect(s.cargoKg).toBe(CARGO_UNIT_KG);
    expect(s.fuel).toBe(s.fuelMax);
    expect(s.phase).toBe("rolling");
  });

  it("startOn matches the old spawn", () => {
    const a = startOn(WORLD, "home", 1);
    expect(a.runway).toBe(WORLD.spawn.runway);
    expect(a.heading).toBeCloseTo(WORLD.spawn.heading, 9);
    expect(a.pos.x).toBeCloseTo(WORLD.spawn.pos.x, 9);
    expect(a.pos.y).toBeCloseTo(WORLD.spawn.pos.y, 9);
    expect(a.pos.z).toBeCloseTo(WORLD.spawn.pos.z, 9);
  });
});
