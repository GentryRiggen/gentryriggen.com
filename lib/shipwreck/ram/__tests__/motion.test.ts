import { olympic } from "../../ships/olympic";
import type { RammerSpec } from "../types";
import {
  MIN_SIDE_HALF_M,
  RAMMER_BOW_X,
  createRammerPose,
  rammerPose,
  rammerSpray,
  rammerTurnAtS,
  sideHalfBreadth,
  type RammerPose,
  type RammerTarget,
} from "../motion";

const RAMMER = olympic.rammer as RammerSpec;
/** The Olympic at the hit, turned off the earth's axes to catch frame slips. */
const TARGET: RammerTarget = {
  x: 120,
  y: -40,
  heading: 0.4,
  speedMs: 8.23,
  halfBreadthM: 2.3,
};
const HALF_LIFE_S = 150;
/** Her stern and her widest half-breadth (the Olympic's, ship-frame x). */
const STERN_X = -138.7;
const MID_HALF = 14.1;

const deg = (r: number) => (r * 180) / Math.PI;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The target's own way: steady before the hit, losing it after (R5). */
function runOn(t: number, v: number): number {
  if (t <= 0) return v * t;
  const k = Math.LN2 / HALF_LIFE_S;
  return (v / k) * (1 - Math.exp(-k * t));
}

/** The rammer's bow tip in the target's frame at `t` (u along, v to port). */
function bowInTarget(
  r: RammerSpec,
  t: number,
  tg: RammerTarget,
  out: RammerPose
): { u: number; v: number } {
  rammerPose(r, t, tg, out);
  const bx = out.x + RAMMER_BOW_X * Math.cos(out.heading);
  const by = out.y + RAMMER_BOW_X * Math.sin(out.heading);
  const d = runOn(t, tg.speedMs);
  const cx = tg.x + d * Math.cos(tg.heading);
  const cy = tg.y + d * Math.sin(tg.heading);
  const dx = bx - cx;
  const dy = by - cy;
  return {
    u: dx * Math.cos(tg.heading) + dy * Math.sin(tg.heading),
    v: -dx * Math.sin(tg.heading) + dy * Math.cos(tg.heading),
  };
}

describe("rammerPose (R11, R12)", () => {
  const out = createRammerPose();

  it.each(["starboard", "port"] as const)(
    "puts her bow tip on the target's %s side at hitX at contact",
    (side) => {
      const r = { ...RAMMER, side };
      const b = bowInTarget(r, 0, TARGET, out);
      const sideV = (side === "port" ? 1 : -1) * TARGET.halfBreadthM;
      expect(Math.abs(b.u - r.hitX)).toBeLessThan(1);
      expect(Math.abs(b.v - sideV)).toBeLessThan(1);
    }
  );

  it.each(["starboard", "port"] as const)(
    "runs abreast and astern on the %s side, 40 m or more off, before the run-in",
    (side) => {
      const r = { ...RAMMER, side };
      const s = side === "port" ? 1 : -1;
      for (const t of [-r.approachS - 0.01, -r.approachS - 10, -90]) {
        rammerPose(r, t, TARGET, out);
        // Steaming her course, on that side, off it by 40 m or more.
        expect(Math.abs(deg(wrap(out.heading - TARGET.heading)))).toBeLessThan(
          0.01
        );
        const b = bowInTarget(r, t, TARGET, out);
        expect(s * b.v - TARGET.halfBreadthM).toBeGreaterThanOrEqual(40);
        // Abreast of her (her bow beside the target's after half) or astern.
        expect(b.u).toBeLessThan(0);
        expect(b.u).toBeGreaterThan(STERN_X - 140);
      }
    }
  );

  it("lays the run-in out from the fixed hit point, whatever the target's speed", () => {
    // The run-in never reads speedMs: contact stays exact for any target,
    // and she is abreast only when the speeds are close (the real case).
    const a = createRammerPose();
    for (const t of [-30, -21, -10, -3, 0]) {
      rammerPose(RAMMER, t, TARGET, out);
      rammerPose(RAMMER, t, { ...TARGET, speedMs: 0 }, a);
      expect(a.x).toBeCloseTo(out.x, 9);
      expect(a.y).toBeCloseTo(out.y, 9);
      expect(a.heading).toBeCloseTo(out.heading, 9);
    }
    // At the story's speed, her bow is beside the target's after half as
    // she puts her helm over.
    const b = bowInTarget(RAMMER, rammerTurnAtS(RAMMER), TARGET, out);
    expect(b.u).toBeGreaterThan(STERN_X);
    expect(b.u).toBeLessThan(0);
  });

  it("never takes her side as narrower than MIN_SIDE_HALF_M", () => {
    expect(sideHalfBreadth(2.29)).toBe(2.29);
    expect(sideHalfBreadth(0)).toBe(MIN_SIDE_HALF_M);
    expect(sideHalfBreadth(-1)).toBe(MIN_SIDE_HALF_M);
    expect(sideHalfBreadth(NaN)).toBe(MIN_SIDE_HALF_M);
    expect(MIN_SIDE_HALF_M).toBeGreaterThan(0);
    // A pointed end at the ram's depth: the bow still lands on a side,
    // not her centreline.
    const tg = { ...TARGET, halfBreadthM: sideHalfBreadth(0) };
    const b = bowInTarget(RAMMER, 0, tg, out);
    expect(Math.abs(b.v + MIN_SIDE_HALF_M)).toBeLessThan(1);
  });

  it("strikes at angleDeg off the target's course, turned toward her", () => {
    rammerPose(RAMMER, 0, TARGET, out);
    const rel = deg(wrap(out.heading - TARGET.heading));
    expect(Math.abs(Math.abs(rel) - RAMMER.angleDeg)).toBeLessThan(1);
    // On her starboard side, turned to port (toward her).
    expect(rel).toBeGreaterThan(0);
    const port = rammerPose({ ...RAMMER, side: "port" }, 0, TARGET, out);
    expect(deg(wrap(port.heading - TARGET.heading))).toBeLessThan(0);
  });

  it("turns in during the run-in, at rammerTurnAtS", () => {
    const at = rammerTurnAtS(RAMMER);
    expect(at).toBeLessThan(0);
    expect(at).toBeGreaterThan(-RAMMER.approachS);
    const before = rammerPose(RAMMER, at - 0.01, TARGET, out).heading;
    expect(Math.abs(wrap(before - TARGET.heading))).toBeLessThan(1e-6);
    const after = rammerPose(RAMMER, at + 2, TARGET, out).heading;
    expect(Math.abs(wrap(after - TARGET.heading))).toBeGreaterThan(0.02);
  });

  it("smashes her bow at contact: 0 before, 1 from a second after", () => {
    for (const t of [-30, -5, -0.5, 0])
      expect(rammerPose(RAMMER, t, TARGET, out).smashed).toBe(0);
    for (const t of [1, 1.5, 30, 2400])
      expect(rammerPose(RAMMER, t, TARGET, out).smashed).toBe(1);
    const mid = rammerPose(RAMMER, 0.5, TARGET, out).smashed;
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
  });

  it("heels about 10° after the blow and rights within 20 s", () => {
    let peak = 0;
    for (let t = -30; t <= 30; t += 0.05) {
      const h = rammerPose(RAMMER, t, TARGET, out).heelDeg;
      if (t < 0) expect(h).toBe(0);
      peak = Math.max(peak, h);
    }
    expect(peak).toBeGreaterThanOrEqual(8);
    expect(peak).toBeLessThanOrEqual(12);
    for (let t = 20; t <= 600; t += 1)
      expect(Math.abs(rammerPose(RAMMER, t, TARGET, out).heelDeg)).toBeLessThan(
        1
      );
  });

  it("is pure: the same pose in time order or at random times", () => {
    const times: number[] = [];
    for (let t = -40; t <= 300; t += 0.37) times.push(t);
    const inOrder = times.map((t) => ({
      ...rammerPose(RAMMER, t, TARGET, out),
    }));
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let k = 0; k < 500; k += 1) {
      const i = Math.floor(rand() * times.length);
      expect({ ...rammerPose(RAMMER, times[i], TARGET, out) }).toEqual(
        inOrder[i]
      );
    }
    // With no `out`, a fresh pose.
    const fresh = rammerPose(RAMMER, 3.5, TARGET);
    expect(fresh).not.toBe(out);
    expect(fresh).toEqual({ ...rammerPose(RAMMER, 3.5, TARGET, out) });
  });

  it.each<[string, RammerTarget, "port" | "starboard"]>([
    ["moving on, losing way", TARGET, "starboard"],
    ["slower", { ...TARGET, speedMs: 4 }, "starboard"],
    ["stopped", { ...TARGET, speedMs: 0 }, "starboard"],
    ["port side", TARGET, "port"],
  ])(
    "never has her bow inside the target's hull after 2 s (%s)",
    (_, tg, side) => {
      const r = { ...RAMMER, side };
      const s = side === "port" ? 1 : -1;
      for (let t = 2; t <= 2400; t += t < 120 ? 0.1 : 5) {
        const b = bowInTarget(r, t, tg, out);
        const along = b.u >= STERN_X && b.u <= r.hitX + 270;
        // Aft of the hit she is at most as wide as there; forward she
        // widens to her widest over 40 m (her run's taper, roughly).
        const k = Math.min(1, Math.max(0, (b.u - r.hitX) / 40));
        const half = tg.halfBreadthM + (MID_HALF - tg.halfBreadthM) * k;
        const inside = along && s * b.v < half;
        if (inside) throw new Error(`bow inside her at t=${t.toFixed(1)}`);
      }
    }
  );

  it("falls astern and drifts off", () => {
    const b = bowInTarget(RAMMER, 120, TARGET, out);
    expect(b.u).toBeLessThan(STERN_X - 100);
    // Stopped by then (her speed off the target's: all hers).
    const p1 = rammerPose(RAMMER, 300, TARGET, out);
    const x1 = p1.x;
    const y1 = p1.y;
    const p2 = rammerPose(RAMMER, 400, TARGET, out);
    expect(Math.hypot(p2.x - x1, p2.y - y1)).toBeLessThan(5);
  });

  it("allocates nothing with `out` and returns it", () => {
    expect(rammerPose(RAMMER, 1, TARGET, out)).toBe(out);
  });
});

describe("rammerSpray (R11)", () => {
  it("bursts at contact and is gone in a few seconds", () => {
    expect(rammerSpray(-0.1)).toBe(0);
    expect(rammerSpray(0.3)).toBeGreaterThan(0.5);
    expect(rammerSpray(6)).toBe(0);
  });
});
