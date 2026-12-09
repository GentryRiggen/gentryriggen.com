import { BOW_OUT_S, empress } from "../../ships/empress";
import { olympic } from "../../ships/olympic";
import { ramRun } from "../ramSpec";
import type { RammerSpec } from "../types";
import {
  MIN_SIDE_HALF_M,
  PASS_BY_OFF_M,
  RAMMER_BOW_X,
  createRammerBody,
  createRammerPose,
  rammerBody,
  rammerCrushBack,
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

describe("rammerPose, the straight path (ram mode, R13)", () => {
  const out = createRammerPose();
  /** A Fitzgerald-like rammer into the Titanic amidships, square on. */
  const STRAIGHT: RammerSpec = {
    kind: "fitzgerald",
    hitX: -7,
    side: "starboard",
    angleDeg: 90,
    speedKn: 14,
    approachS: 30,
    path: "straight",
    bowXM: 108.9,
  };
  const MID_TARGET: RammerTarget = { ...TARGET, halfBreadthM: 14.1 };

  /** Her bow tip (bowXM ahead) in the target's frame at t. */
  function tip(r: RammerSpec, t: number, tg: RammerTarget) {
    rammerPose(r, t, tg, out);
    const bx = out.x + (r.bowXM ?? RAMMER_BOW_X) * Math.cos(out.heading);
    const by = out.y + (r.bowXM ?? RAMMER_BOW_X) * Math.sin(out.heading);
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

  it.each<[string, number, "port" | "starboard"]>([
    ["moving", 8.23, "starboard"],
    ["slow", 2, "starboard"],
    ["stopped", 0, "starboard"],
    ["moving", 8.23, "port"],
    ["stopped", 0, "port"],
  ])("lands on time on a %s target's %s side", (_, speedMs, side) => {
    const r = { ...STRAIGHT, side };
    const tg = { ...MID_TARGET, speedMs };
    const s = side === "port" ? 1 : -1;
    const b = tip(r, 0, tg);
    expect(Math.abs(b.u - r.hitX)).toBeLessThan(0.01);
    expect(Math.abs(b.v - s * tg.halfBreadthM)).toBeLessThan(0.01);
    // Off her side before, closing at her speed, never inside her.
    for (const t of [-30, -20, -10, -2, -0.5]) {
      const p = tip(r, t, tg);
      expect(s * p.v - tg.halfBreadthM).toBeCloseTo(
        -t * r.speedKn * 0.514444,
        3
      );
    }
  });

  it("is on her final course the whole run-in, square to the target", () => {
    for (const t of [-30, -15, -1, 0]) {
      const p = rammerPose(STRAIGHT, t, MID_TARGET, out);
      expect(deg(wrap(p.heading - MID_TARGET.heading))).toBeCloseTo(90, 6);
      expect(p.smashed).toBe(0);
    }
    expect(rammerTurnAtS(STRAIGHT)).toBe(-STRAIGHT.approachS);
    // Seeking: the same pose in any order (pure).
    const a = { ...rammerPose(STRAIGHT, -12.3, MID_TARGET, out) };
    rammerPose(STRAIGHT, 40, MID_TARGET, out);
    expect({ ...rammerPose(STRAIGHT, -12.3, MID_TARGET, out) }).toEqual(a);
  });

  it("puts her origin her own bow's reach behind the tip", () => {
    const p = rammerPose(STRAIGHT, -5, MID_TARGET, out);
    const q = rammerPose({ ...STRAIGHT, bowXM: undefined }, -5, MID_TARGET);
    const gap = Math.hypot(p.x - q.x, p.y - q.y);
    expect(gap).toBeCloseTo(108.9 - RAMMER_BOW_X, 6);
  });

  it("smashes, recoils and loses her way after the blow, as the beside path", () => {
    expect(rammerPose(STRAIGHT, 1, MID_TARGET, out).smashed).toBe(1);
    for (const t of [2, 10, 60, 600]) {
      const b = tip(STRAIGHT, t, { ...MID_TARGET, speedMs: 0 });
      expect(-b.v).toBeGreaterThanOrEqual(MID_TARGET.halfBreadthM);
    }
  });
});

describe("ram mode's crushed bow and her own sim (R14, R16)", () => {
  const out = createRammerPose();
  const STRAIGHT: RammerSpec = {
    kind: "fitzgerald",
    hitX: -7,
    side: "starboard",
    angleDeg: 90,
    speedKn: 14,
    approachS: 30,
    path: "straight",
    bowXM: 108.9,
  };
  const STOPPED: RammerTarget = { ...TARGET, speedMs: 0, halfBreadthM: 14.1 };

  /** Her crushed stem (out from the struck side, m) on a stopped target. */
  function stemOut(r: RammerSpec, t: number, tg: RammerTarget): number {
    rammerPose(r, t, tg, out);
    const reach = (r.bowXM ?? RAMMER_BOW_X) - rammerCrushBack(r, out.smashed);
    const dx = out.x + reach * Math.cos(out.heading) - tg.x;
    const dy = out.y + reach * Math.sin(out.heading) - tg.y;
    const v = -dx * Math.sin(tg.heading) + dy * Math.cos(tg.heading);
    return (r.side === "port" ? 1 : -1) * v - tg.halfBreadthM;
  }

  it("crushes back by crushM over the smash", () => {
    expect(rammerCrushBack({ crushM: 12 }, 0)).toBe(0);
    expect(rammerCrushBack({ crushM: 12 }, 0.5)).toBe(6);
    expect(rammerCrushBack({ crushM: 12 }, 1)).toBe(12);
    expect(rammerCrushBack({}, 1)).toBe(0);
  });

  it("drives her bow on by approachM, so the crushed stem stays at the side", () => {
    const r = { ...STRAIGHT, approachM: 6, crushM: 9 };
    // Right at the blow her stem is at the side, not off it by the crush.
    expect(Math.abs(stemOut(r, 0, STOPPED))).toBeLessThan(0.01);
    expect(stemOut(r, 1, STOPPED)).toBeLessThan(
      stemOut({ ...r, approachM: undefined }, 1, STOPPED)
    );
    for (const side of ["starboard", "port"] as const)
      for (const t of [0.1, 0.25, 0.5, 1, 2, 5, 10, 60, 600])
        expect(stemOut({ ...r, side }, t, STOPPED)).toBeGreaterThan(-0.01);
  });

  it.each<[string, string, boolean]>([
    ["titanic", "fitzgerald", false],
    ["titanic", "fitzgerald", true],
    ["fitzgerald", "titanic", true],
    ["carpathia", "lusitania", true],
  ])(
    "keeps the %s's rammer (the %s, stopped %s) out of her side",
    (target, kind, stopped) => {
      const run = ramRun(
        target as "titanic",
        kind as "fitzgerald",
        stopped ? { stopped: true } : {}
      );
      const r = run.target.rammer as RammerSpec;
      expect(r.approachM).toBeGreaterThan(0);
      expect(r.crushM!).toBeGreaterThanOrEqual(r.approachM!);
      for (const t of [0, 0.5, 1, 3, 30, 600])
        expect(stemOut(r, t, STOPPED)).toBeGreaterThan(-0.01);
    }
  );

  it("holds her bow in the side for holdS, then backs her off as before", () => {
    const r = { ...STRAIGHT, approachM: 6, crushM: 6, holdS: 5 };
    const free = { ...r, holdS: undefined };
    // In the side (the crushed stem at it) until the hold ends.
    for (const t of [1, 2, 3.5, 5])
      expect(Math.abs(stemOut(r, t, STOPPED))).toBeLessThan(0.01);
    // Without a hold she is already off the side by then.
    expect(stemOut(free, 3, STOPPED)).toBeGreaterThan(2);
    // After it, the same after-motion shifted by the hold.
    for (const t of [6, 10, 30, 300]) {
      const a = { ...rammerPose(r, t, STOPPED, out) };
      const b = { ...rammerPose(free, t - 5, STOPPED, out) };
      expect(a.x).toBeCloseTo(b.x, 6);
      expect(a.y).toBeCloseTo(b.y, 6);
      expect(a.heading).toBeCloseTo(b.heading, 9);
      expect(a.heelDeg).toBeCloseTo(b.heelDeg, 9);
    }
    // The run-in and the crush are untouched.
    for (const t of [-30, -1, 0]) {
      const a = { ...rammerPose(r, t, STOPPED, out) };
      expect({ ...rammerPose(free, t, STOPPED, out) }).toEqual(a);
    }
    const half = rammerPose(r, 0.5, STOPPED, out).smashed;
    expect(rammerPose(free, 0.5, STOPPED, out).smashed).toBe(half);
  });

  it("keeps her bow in the side for good with staysIn (R10's toggle off)", () => {
    const r = { ...STRAIGHT, approachM: 6, crushM: 6, staysIn: true };
    const at1 = { ...rammerPose(r, 1, STOPPED, out) };
    for (const t of [1, 5, 60, 600, 3600]) {
      expect(Math.abs(stemOut(r, t, STOPPED))).toBeLessThan(0.01);
      const p = rammerPose(r, t, STOPPED, out);
      expect(p.x).toBeCloseTo(at1.x, 9);
      expect(p.y).toBeCloseTo(at1.y, 9);
      expect(p.heading).toBeCloseTo(at1.heading, 9);
      expect(p.heelDeg).toBe(0);
      expect(p.smashed).toBe(1);
    }
    // It overrides a hold.
    expect({ ...rammerPose({ ...r, holdS: 5 }, 60, STOPPED, out) }).toEqual({
      ...rammerPose(r, 60, STOPPED, out),
    });
  });

  it("drifts her out from the side after the recoil at driftMs", () => {
    const r = { ...STRAIGHT, approachM: 6, crushM: 6, holdS: 5, driftMs: 0.25 };
    const still = { ...r, driftMs: undefined };
    // Nothing while her bow is in.
    expect(stemOut(r, 4, STOPPED)).toBeCloseTo(stemOut(still, 4, STOPPED), 9);
    // Then further out, by about driftMs a second (her heading swings
    // only a little, so her stem's offset grows with her origin's).
    for (const t of [65, 305, 605])
      expect(stemOut(r, t, STOPPED) - stemOut(still, t, STOPPED)).toBeCloseTo(
        0.25 * (t - 5),
        6
      );
    // Never with staysIn.
    expect(
      Math.abs(stemOut({ ...r, staysIn: true }, 600, STOPPED))
    ).toBeLessThan(0.01);
  });

  it("is the Empress's: the Storstad's bow in for BOW_OUT_S", () => {
    expect(empress.rammer?.holdS).toBe(BOW_OUT_S);
    expect(empress.rammer?.staysIn).toBeUndefined();
    expect(empress.rammer?.driftMs).toBeGreaterThan(0);
  });

  it("leaves HMS Hawke's path alone (no approachM, no crushM)", () => {
    for (const t of [-40, -3, 0, 0.5, 1, 4, 30, 300]) {
      const a = { ...rammerPose(RAMMER, t, TARGET, out) };
      const b = { ...rammerPose({ ...RAMMER, approachM: 0 }, t, TARGET, out) };
      expect(b).toEqual(a);
    }
    expect(RAMMER.approachM).toBeUndefined();
  });

  it("takes her place from the path and her height and attitude from her sim", () => {
    const pose = { x: 10, y: -4, heading: 1.2 };
    const whole = { part: "whole" as const, z: -7, pitch: 0.01, roll: -0.02 };
    const stern = { part: "stern" as const, z: -30, pitch: 0.4, roll: 0.3 };
    const bow = { part: "bow" as const, z: -12, pitch: -0.2, roll: 0.05 };
    const o = createRammerBody();
    expect(rammerBody(pose, [whole], 7.5, o)).toEqual({
      part: "whole",
      x: 10,
      y: -4,
      yaw: 1.2,
      z: -7,
      pitch: 0.01,
      roll: -0.02,
    });
    // Broken: she follows her bow part, wherever it is in the list.
    expect(rammerBody(pose, [stern, bow], 7.5, o)).toMatchObject({
      z: -12,
      pitch: -0.2,
      roll: 0.05,
    });
    // No frame yet: afloat at her draught, level.
    expect(rammerBody(pose, null, 7.5, o)).toMatchObject({
      z: -7.5,
      pitch: 0,
      roll: 0,
    });
    expect(rammerBody(pose, [], 7.5, o)).toBe(o);
  });
});

describe("steering works (the Heritage's What if, R9)", () => {
  // The riverboat at the wharf, bow upstream (+x turned 0.4 rad), struck
  // to port; the tanker's steering holds.
  const heritageRammer: RammerSpec = {
    kind: "asphalt",
    hitX: -4.3,
    side: "port",
    angleDeg: 75,
    speedKn: 7,
    approachS: 30,
    path: "straight",
    bowXM: 80.9,
    crushM: 8.28,
    approachM: 7.51,
    holdS: 40,
    driftMs: 0.15,
    passBy: true,
  };
  const target: RammerTarget = {
    x: 50,
    y: 20,
    heading: 0.4,
    speedMs: 0,
    halfBreadthM: 8,
  };
  /** Her middle's distance out from the riverboat's port side, and along
   *  her line from the hit point. */
  function offAndAlong(p: RammerPose): { off: number; along: number } {
    const ch = Math.cos(target.heading);
    const sh = Math.sin(target.heading);
    const hx = target.x + heritageRammer.hitX * ch - target.halfBreadthM * sh;
    const hy = target.y + heritageRammer.hitX * sh + target.halfBreadthM * ch;
    const dx = p.x - hx;
    const dy = p.y - hy;
    return { along: dx * ch + dy * sh, off: -dx * sh + dy * ch };
  }

  it("steams straight on up her line, about 60 m off, never touching", () => {
    for (const t of [-30, -10, 0, 5, 40, 120, 600]) {
      const p = rammerPose(heritageRammer, t, target);
      const { off, along } = offAndAlong(p);
      expect(off).toBeCloseTo(PASS_BY_OFF_M, 6);
      // Her near side (half her 23.5 m beam) about 60 m out.
      expect(off - 23.5 / 2).toBeGreaterThan(55);
      expect(off - 23.5 / 2).toBeLessThan(65);
      // Upstream at her speed, abreast the hit point at contact.
      expect(along).toBeCloseTo(7 * 0.514444 * t, 6);
      expect(wrap(p.heading - target.heading)).toBeCloseTo(0, 9);
      expect(p.heelDeg).toBe(0);
      expect(p.smashed).toBe(0);
    }
  });
});
