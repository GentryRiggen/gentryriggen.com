import { len, v3, type Vec3 } from "../math";
import {
  STEP,
  TERRAIN_BEND,
  attitudeOf,
  createFlight,
  step,
  takeOff,
  type FlightEvent,
  type FlightInput,
  type FlightState,
} from "../sim/flight";
import type { PlaneDesign } from "../build/design";
import { HOME } from "../world/home";
import {
  backwardsPropPlane,
  noWheelsPlane,
  noWingsPlane,
  oneWingPlane,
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
  heading: number
): FlightState {
  const s = createFlight(design, HOME);
  const turned = createFlight(design, {
    ...HOME,
    spawn: { ...HOME.spawn, heading },
  });
  s.rot = turned.rot;
  s.pos = at;
  s.vel = v3(speed * Math.cos(heading), 0, speed * Math.sin(heading));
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
      fly(s, 1200 * STEP, (st) => {
        if (Math.round(st.t / STEP) % 30 === 0 && st.t > 20)
          inp = { pitch: r() * 2 - 1, roll: r() * 2 - 1 };
        return inp;
      });
      return s.pos;
    };
    const a = run();
    const b = run();
    expect(a.x).toBe(b.x);
    expect(a.y).toBe(b.y);
    expect(a.z).toBe(b.z);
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
    expect(liftX - HOME.spawn.pos.x).toBeGreaterThan(120);
    expect(liftX - HOME.spawn.pos.x).toBeLessThan(320);
    expect(liftV).toBeGreaterThan(22);
    expect(liftV).toBeLessThan(33);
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
    // Cruises at a trainer's pace.
    expect(len(s.vel)).toBeGreaterThan(38);
    expect(len(s.vel)).toBeLessThan(57);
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

  it("a one-winged plane still stays inside the bank clamp", () => {
    const s = launch(oneWingPlane(), v3(1200, 400, 0), 45, 0);
    let worst = 0;
    fly(s, 30, undefined, (st) => {
      worst = Math.max(worst, Math.abs(attitudeOf(st.rot).bank));
    });
    expect(worst).toBeLessThanOrEqual(60 * D + 1e-6);
    expect(Number.isFinite(s.pos.y)).toBe(true);
  });

  it("lands hands off from a lined-up approach", () => {
    const x = RW_START - 400;
    const s = launch(testPlane(), v3(x, RW.centre.y + 40, 0), 30, 0);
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
    });
    expect(s.phase).toBe("landed");
    expect(s.fuel).toBe(s.fuelMax);
    // And off again.
    takeOff(s);
    expect(s.phase).toBe("rolling");
    expect(s.groundTime).toBe(0);
    fly(s, 2);
    expect(len(s.vel)).toBeGreaterThan(1);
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
