import { lusitania } from "@/lib/shipwreck/ships/lusitania";
import { buildHull, hullHalfBreadth } from "@/lib/shipwreck/sim/geometry";
import type { BodyPose, SimFrame, SimTrack } from "@/lib/shipwreck/sim/track";
import type { SceneRuntime } from "../runtime";
import { FX_BUDGET, FxBuffer, type DamageFxFrame } from "../damageFx/fxFrame";
import {
  BROKEN_MOVING_MS,
  WAKE_MIN_MS,
  WakeFx,
  createHullVelocity,
  hullSpeedAt,
  hullVelocityAt,
  wakeOf,
} from "../damageFx/wakeFx";

const KN = 1852 / 3600;
const spec = lusitania;
const hull = buildHull(spec);

function pose(part: BodyPose["part"], over: Partial<BodyPose> = {}): BodyPose {
  return {
    part,
    x: 0,
    y: 0,
    z: -spec.draught,
    pitch: 0,
    roll: 0,
    yaw: 0,
    ...over,
  };
}

function frame(t: number, bodies: BodyPose[], realT = t): SimFrame {
  return {
    t,
    realT,
    bodies,
    water: [],
    waterAboardT: 0,
    trimDeg: 0,
    listDeg: 0,
    power: 1,
    groundedParts: [],
  };
}

function track(frames: SimFrame[], over: Partial<SimTrack> = {}): SimTrack {
  return {
    frames,
    events: [],
    outcome: "sank",
    sankAtT: null,
    brokeAtT: null,
    breakX: null,
    endT: frames[frames.length - 1].t,
    ...over,
  };
}

/** Frames every `step` shown s to `end`, her origin at `x(t)` on yaw `yaw`. */
function moving(
  x: (t: number) => number,
  end = 600,
  step = 1,
  yaw = 0
): SimTrack {
  const frames: SimFrame[] = [];
  for (let t = 0; t <= end + 1e-9; t += step) {
    const d = x(t);
    frames.push(
      frame(t, [
        pose("whole", { x: Math.cos(yaw) * d, y: Math.sin(yaw) * d, yaw }),
      ])
    );
  }
  return track(frames);
}

const runtime = { ice: null } as unknown as SceneRuntime;

function fxFrame(
  tr: SimTrack,
  t: number,
  over: Partial<DamageFxFrame> = {}
): DamageFxFrame {
  const i = tr.frames.findIndex((fr) => fr.t >= t);
  return {
    spec,
    hull,
    track: tr,
    frame: tr.frames[Math.max(0, i)],
    t,
    wall: 12.3,
    played: 12.3,
    dt: 1 / 60,
    quality: "high",
    reducedMotion: false,
    day: true,
    openings: [{} as DamageFxFrame["openings"][number]],
    hits: [],
    seaY: () => 0,
    runtime,
    ...over,
  };
}

function draw(f: DamageFxFrame, fx = new WakeFx(spec, hull)): FxBuffer {
  const out = new FxBuffer(2300);
  fx.update(f, out);
  return out;
}

function alphaSum(out: FxBuffer): number {
  let a = 0;
  for (let i = 0; i < out.n; i += 1) a += out.C[i * 4 + 3];
  return a;
}

describe("hullSpeedAt", () => {
  it("reads a steady speed off the frames, ends included", () => {
    const tr = moving((t) => 5 * t);
    for (const t of [0, 0.5, 10, 333.3, 599, 600])
      expect(hullSpeedAt(tr, t)).toBeCloseTo(5, 6);
  });

  it("follows a decaying way and is 0 once she has none", () => {
    const u0 = 9;
    const k = Math.LN2 / 120;
    const stopAt = 900;
    const run = (t: number) =>
      (u0 / k) * (1 - Math.exp(-k * Math.min(t, stopAt)));
    const tr = moving(run, 1200);
    for (const t of [30, 120, 300, 600]) {
      const want = u0 * Math.exp(-k * t);
      expect(Math.abs(hullSpeedAt(tr, t) - want) / want).toBeLessThan(0.01);
    }
    // Monotone down while she coasts.
    let last = Infinity;
    for (let t = 0; t < stopAt - 5; t += 7) {
      const v = hullSpeedAt(tr, t);
      expect(v).toBeLessThanOrEqual(last + 1e-9);
      last = v;
    }
    expect(hullSpeedAt(tr, 1000)).toBe(0);
  });

  it("divides by REAL seconds where shown time runs faster", () => {
    // Shown = real to 100 s, then each shown second is 6 real ones.
    const frames: SimFrame[] = [];
    for (let t = 0; t <= 200; t += 0.5) {
      const real = t <= 100 ? t : 100 + 6 * (t - 100);
      frames.push(frame(t, [pose("whole", { x: 2 * real })], real));
    }
    const tr = track(frames);
    expect(hullSpeedAt(tr, 50)).toBeCloseTo(2, 6);
    expect(hullSpeedAt(tr, 100)).toBeCloseTo(2, 6);
    expect(hullSpeedAt(tr, 150)).toBeCloseTo(2, 6);
  });

  it("counts only horizontal motion (not heave, pitch or roll)", () => {
    const frames: SimFrame[] = [];
    for (let t = 0; t <= 120; t += 0.1)
      frames.push(
        frame(t, [
          pose("whole", {
            z: -spec.draught + 2 * Math.sin(t),
            pitch: 0.05 * Math.sin(t * 0.7),
            roll: 0.2 * Math.sin(t * 0.4),
          }),
        ])
      );
    expect(hullSpeedAt(track(frames), 60)).toBe(0);
  });

  it("gives her direction of travel too", () => {
    const yaw = 0.6;
    const tr = moving((t) => 4 * t, 100, 1, yaw);
    const v = createHullVelocity();
    expect(hullVelocityAt(tr, 50, "whole", v)).toBeCloseTo(4, 6);
    expect(v.vx).toBeCloseTo(4 * Math.cos(yaw), 6);
    expect(v.vy).toBeCloseTo(4 * Math.sin(yaw), 6);
  });

  it("holds her first speed before the first frame (the run-in)", () => {
    const tr = moving((t) => 7 * t);
    expect(hullSpeedAt(tr, -30)).toBeCloseTo(7, 6);
  });

  it("is the same answer whatever was asked before (seeking)", () => {
    const tr = moving((t) => 300 * (1 - Math.exp(-t / 60)));
    const fresh = hullSpeedAt(tr, 222);
    for (const t of [500, 0, 10, 599, 3]) hullSpeedAt(tr, t);
    expect(hullSpeedAt(tr, 222)).toBe(fresh);
  });

  it("reads a broken part, falling back to the whole before the break", () => {
    const frames: SimFrame[] = [];
    for (let t = 0; t <= 100; t += 1) {
      const x = 3 * t;
      frames.push(
        frame(
          t,
          t < 50
            ? [pose("whole", { x })]
            : [pose("bow", { x }), pose("stern", { x: 150 })]
        )
      );
    }
    const tr = track(frames, { brokeAtT: 50, breakX: 0 });
    expect(hullSpeedAt(tr, 48, "bow")).toBeCloseTo(3, 6);
    expect(hullSpeedAt(tr, 80, "bow")).toBeCloseTo(3, 6);
    expect(hullSpeedAt(tr, 80, "stern")).toBe(0);
    // The whole is gone after the break: the window's far side is not read.
    expect(hullSpeedAt(tr, 80, "whole")).toBe(0);
  });

  it("is 0 for a track too short to tell", () => {
    expect(hullSpeedAt(track([frame(0, [pose("whole")])]), 0)).toBe(0);
  });
});

describe("wakeOf", () => {
  it("makes nothing when she is stopped or barely moving", () => {
    for (const v of [0, 0.1, WAKE_MIN_MS - 0.01, NaN, -3])
      expect(wakeOf(v, 240)).toEqual({
        bow: 0,
        wake: 0,
        spreadM: 0,
        lengthM: 0,
        heightM: 0,
      });
  });

  it("grows with speed, never shrinking", () => {
    let prev = wakeOf(0, 240);
    for (let v = 0.2; v <= 16; v += 0.2) {
      const w = wakeOf(v, 240);
      expect(w.bow).toBeGreaterThanOrEqual(prev.bow);
      expect(w.wake).toBeGreaterThanOrEqual(prev.wake);
      expect(w.heightM).toBeGreaterThanOrEqual(prev.heightM);
      expect(w.lengthM).toBeGreaterThanOrEqual(prev.lengthM);
      expect(w.spreadM).toBeGreaterThanOrEqual(prev.spreadM);
      expect(w.bow).toBeLessThanOrEqual(1);
      expect(w.wake).toBeLessThanOrEqual(1);
      prev = w;
    }
  });

  it("throws a big white bow wave at 20 knots and a ripple at 3", () => {
    const fast = wakeOf(20 * KN, 240);
    const slow = wakeOf(3 * KN, 240);
    expect(fast.bow).toBeGreaterThan(0.9);
    expect(fast.heightM).toBeGreaterThan(3);
    expect(fast.heightM).toBeLessThan(6);
    expect(slow.bow).toBeLessThan(0.1);
    expect(slow.heightM).toBeLessThan(0.2);
    // Wake length in proportion to speed.
    expect(fast.lengthM / slow.lengthM).toBeCloseTo(20 / 3, 6);
  });

  it("keeps a small ship's bow wave in proportion to her", () => {
    expect(wakeOf(10, 40).heightM).toBeLessThanOrEqual(2);
  });
});

describe("WakeFx", () => {
  const fast = moving((t) => 10 * t);

  it("draws foam for a ship with way, within her budget", () => {
    for (const quality of ["high", "medium", "low"] as const) {
      const out = draw(fxFrame(fast, 100, { quality }));
      expect(out.n).toBeGreaterThan(FX_BUDGET[quality].wake * 0.5);
      expect(out.n).toBeLessThanOrEqual(FX_BUDGET[quality].wake);
    }
  });

  it("draws nothing once she has lost her way", () => {
    const stopped = moving(() => 0);
    expect(draw(fxFrame(stopped, 100)).n).toBe(0);
  });

  it("is whiter the faster she goes", () => {
    const slow = moving((t) => 2 * t);
    expect(alphaSum(draw(fxFrame(fast, 100)))).toBeGreaterThan(
      2 * alphaSum(draw(fxFrame(slow, 100)))
    );
  });

  it("puts the bow wave off her stem and the churn astern", () => {
    const out = draw(fxFrame(fast, 100));
    const here = fast.frames[100].bodies[0].x;
    let ahead = 0;
    let astern = 0;
    for (let i = 0; i < out.n; i += 1) {
      const x = out.P[i * 3];
      if (x > here + hull.xMax - 80) ahead += 1;
      if (x < here + hull.xMin - 5) astern += 1;
      // On the sea, nowhere near her decks.
      expect(out.P[i * 3 + 1]).toBeGreaterThan(-0.5);
      expect(out.P[i * 3 + 1]).toBeLessThan(8);
    }
    expect(ahead).toBeGreaterThan(20);
    expect(astern).toBeGreaterThan(20);
  });

  it("makes no wake for a push across her (a ram, a wave)", () => {
    const sideways: SimFrame[] = [];
    for (let t = 0; t <= 200; t += 1)
      sideways.push(frame(t, [pose("whole", { y: 3 * t })]));
    expect(draw(fxFrame(track(sideways), 100)).n).toBe(0);
  });

  it("stands still while paused: played time, not the wall clock (1.53)", () => {
    const fx = new WakeFx(spec, hull);
    const a = draw(fxFrame(fast, 100, { wall: 5, played: 40 }), fx);
    const b = draw(fxFrame(fast, 100, { wall: 95, played: 40 }), fx);
    expect(b.n).toBe(a.n);
    expect(Array.from(b.P.subarray(0, b.n * 3))).toEqual(
      Array.from(a.P.subarray(0, a.n * 3))
    );
    // Playing on, it flows.
    const c = draw(fxFrame(fast, 100, { wall: 5, played: 41.5 }), fx);
    expect(Array.from(c.P.subarray(0, c.n * 3))).not.toEqual(
      Array.from(a.P.subarray(0, a.n * 3))
    );
  });

  it("is the same picture at a time however she got there (seeking)", () => {
    const fx = new WakeFx(spec, hull);
    const at = fxFrame(fast, 250);
    const first = draw(at, fx);
    draw(fxFrame(fast, 20), fx);
    draw(fxFrame(fast, 590), fx);
    const again = draw(at, fx);
    expect(again.n).toBe(first.n);
    expect(Array.from(again.P.subarray(0, again.n * 3))).toEqual(
      Array.from(first.P.subarray(0, first.n * 3))
    );
  });

  it("rides the storm's sea", () => {
    const out = draw(fxFrame(fast, 100, { seaY: () => 5 }));
    expect(out.n).toBeGreaterThan(0);
    for (let i = 0; i < out.n; i += 1)
      expect(out.P[i * 3 + 1]).toBeGreaterThan(4.9);
  });

  it("stays in the open lead in the pack ice, none once it closes", () => {
    const here = fast.frames[100].bodies[0].x;
    const lead = [here, 0, 200, 40] as [number, number, number, number];
    const iceRuntime = (l: typeof lead) =>
      ({
        ice: { lead: l, pool: [0, 0], crack: [0, 0, 1, 0] },
      }) as unknown as SceneRuntime;
    const open = draw(fxFrame(fast, 100, { runtime: iceRuntime(lead) }));
    expect(open.n).toBeGreaterThan(0);
    for (let i = 0; i < open.n; i += 1) {
      const dx = (open.P[i * 3] - lead[0]) / lead[2];
      const dz = (open.P[i * 3 + 2] - lead[1]) / lead[3];
      expect(dx * dx + dz * dz).toBeLessThanOrEqual(0.8 + 1e-9);
    }
    const closed = draw(
      fxFrame(fast, 100, { runtime: iceRuntime([here, 0, 0, 0]) })
    );
    expect(closed.n).toBe(0);
  });

  it("draws nothing for a broken ship whose parts have lost their way", () => {
    const frames: SimFrame[] = [];
    for (let t = 0; t <= 100; t += 1)
      frames.push(
        frame(
          t,
          t < 50
            ? [pose("whole", { x: 10 * Math.min(t, 40) })]
            : [
                pose("bow", { x: 400 + (BROKEN_MOVING_MS / 2) * (t - 50) }),
                pose("stern", { x: 400 }),
              ]
        )
      );
    const tr = track(frames, { brokeAtT: 50, breakX: 0 });
    expect(draw(fxFrame(tr, 80)).n).toBe(0);
  });

  it("calmer with reduced motion, but still there", () => {
    const out = draw(fxFrame(fast, 100, { reducedMotion: true }));
    expect(out.n).toBeGreaterThan(0);
  });

  describe("foam lying on the water", () => {
    const out = draw(fxFrame(fast, 100));
    const here = fast.frames[100].bodies[0].x;
    const bowWave = wakeOf(10, hull.xMax - hull.xMin);
    /** Ship-frame x, height over the sea and lateral offset of point i. */
    const at = (i: number) => ({
      x: out.P[i * 3] - here,
      y: out.P[i * 3 + 1],
      lat: Math.abs(out.P[i * 3 + 2]),
    });
    /** How far point i lies off her side at the waterline (m). */
    const offHull = (i: number) => {
      const p = at(i);
      return p.lat - hullHalfBreadth(hull, p.x, spec.draught);
    };

    it("is all flat streaks (negative size), none of them big puffs", () => {
      for (let i = 0; i < out.n; i += 1) {
        expect(out.S[i]).toBeLessThan(0);
        expect(-out.S[i]).toBeLessThanOrEqual(3);
      }
    });

    it("sits on the sea, only the bow curl rising", () => {
      for (let i = 0; i < out.n; i += 1) {
        const p = at(i);
        expect(p.y).toBeGreaterThan(0.04);
        expect(p.y).toBeLessThan(bowWave.heightM + 0.2);
        // Away from her stem, all of it lies on the water.
        if (p.x < hull.xMax - 40) expect(p.y).toBeLessThan(0.2);
      }
    });

    it("hugs her side amidships, within 3 m of her plating", () => {
      let n = 0;
      for (let i = 0; i < out.n; i += 1) {
        const p = at(i);
        // (Forward of this the bow wave's crest peels away from her.)
        if (p.x < -40 || p.x > 30) continue;
        n += 1;
        expect(offHull(i)).toBeGreaterThan(-0.05);
        expect(offHull(i)).toBeLessThan(3);
      }
      expect(n).toBeGreaterThan(10);
    });

    it("piles against her stem, most of it within 3 m of her", () => {
      let n = 0;
      let near = 0;
      for (let i = 0; i < out.n; i += 1) {
        const p = at(i);
        if (p.x < hull.xMax - 15 || p.x > hull.xMax - 1) continue;
        n += 1;
        // (Risen water stands off her flare, so measure it there.)
        const flare =
          hullHalfBreadth(hull, p.x, spec.draught + p.y) -
          hullHalfBreadth(hull, p.x, spec.draught);
        if (offHull(i) - Math.max(0, flare) < 3) near += 1;
      }
      expect(n).toBeGreaterThan(20);
      expect(near / n).toBeGreaterThan(0.8);
    });

    it("fans out astern in a V, its arms wider the further back", () => {
      const sternX = hull.xMin;
      let nearMax = 0;
      let farMax = 0;
      let nearN = 0;
      let farN = 0;
      for (let i = 0; i < out.n; i += 1) {
        const p = at(i);
        const behind = sternX - p.x;
        if (behind > 5 && behind < 25) {
          nearN += 1;
          nearMax = Math.max(nearMax, p.lat);
        } else if (behind > 60 && behind < 90) {
          farN += 1;
          farMax = Math.max(farMax, p.lat);
        }
      }
      expect(nearN).toBeGreaterThan(10);
      expect(farN).toBeGreaterThan(5);
      // About tan 19.5° × the 60 m between them.
      expect(farMax - nearMax).toBeGreaterThan(12);
    });
  });
});
