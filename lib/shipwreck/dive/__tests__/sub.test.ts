import { boxShip } from "../../sim/__tests__/testShips";
import type { BodyPose, SimTrack } from "../../sim/track";
import { earthToShip, shipToEarth, type V3 } from "../../walk/slope";
import type { HullPiece } from "../../walk/swim";
import { WALK_TURN_PER_PX } from "../../walk/types";
import { wreckLie } from "../lie";
import {
  BUMP_EVERY_S,
  BUMP_QUIET_S,
  SUB_FLOOR_CLEAR_M,
  SUB_PITCH_LIMIT,
  SUB_RADIUS_M,
  SUB_RISE_MS,
  SUB_SEA_CLEAR_M,
  SUB_SPEED_MS,
  SUB_STRAFE_MS,
  SLIDE_MAX,
  slideIntoRoom,
  stepSub,
  subAt,
  subWorld,
  type SubInput,
  type SubState,
  type SubWorld,
} from "../sub";

/**
 * Fast checks of the sub on a 100 m box ship (20 m beam, 12 m deep, a
 * 40 m × 10 m deckhouse up to 20 m) on a flat 300 m floor. The same rules
 * on real end frames are in subSims.test.ts (the sims lane).
 */

const FLOOR = -300;
const spec = boxShip({
  length: 100,
  beam: 20,
  depth: 12,
  draught: 5,
  kg: 7,
  seaDepthM: -FLOOR,
  compartments: [],
  extra: {
    superstructure: [{ fromX: -20, toX: 20, topZ: 20, halfBreadthM: 5 }],
  },
});
const DT = 1 / 60;

const pose = (more: Partial<BodyPose> = {}): BodyPose => ({
  part: "whole",
  x: 0,
  y: 0,
  z: -200,
  pitch: 0,
  roll: 0,
  yaw: 0,
  ...more,
});

const piece = (p: BodyPose, more: Partial<HullPiece> = {}): HullPiece => ({
  pose: p,
  spec,
  superstructure: spec.superstructure,
  ...more,
});

const world = (pieces: HullPiece[], floor = FLOOR): SubWorld => ({
  pieces,
  floorAt: () => floor,
});
const open = world([]);

const idle: SubInput = { forward: 0, strafe: 0, rise: 0, lookDx: 0, lookDy: 0 };
const input = (more: Partial<SubInput>): SubInput => ({ ...idle, ...more });

/** Steps `secs` at 60 fps; returns the state and the times it bumped. */
function drive(
  s: SubState,
  inp: SubInput,
  secs: number,
  w: SubWorld,
  t0 = 0
): { s: SubState; bumps: number[]; t: number } {
  const bumps: number[] = [];
  let t = t0;
  const n = Math.round(secs / DT);
  for (let i = 0; i < n; i += 1) {
    t += DT;
    const r = stepSub(s, inp, DT, w, t);
    s = r.state;
    if (r.bumped) bumps.push(t);
  }
  return { s, bumps, t };
}

const speed = (s: SubState) => Math.hypot(s.vx, s.vy, s.vz);
const at = (s: SubState): V3 => [s.x, s.y, s.z];

/** The section's half-breadth at (x, z) of the box ship: 10 m, 0 beyond. */
function insideBox(p: readonly number[], pc: HullPiece): boolean {
  const [x, y, z] = earthToShip(pc.pose, p);
  const lo = Math.max(-50, pc.fromX ?? -Infinity);
  const hi = Math.min(50, pc.toX ?? Infinity);
  if (x < lo || x > hi) return false;
  if (z >= 0 && z <= 12 && Math.abs(y) < 10) return true;
  return x >= -20 && x <= 20 && z >= 12 && z <= 20 && Math.abs(y) < 5;
}

/** Whether a 1.45 m sphere at p (26 points on it, and its centre) is clear. */
function sphereClear(p: V3, pieces: readonly HullPiece[]): boolean {
  const r = SUB_RADIUS_M - 0.05;
  for (const dx of [-1, 0, 1])
    for (const dy of [-1, 0, 1])
      for (const dz of [-1, 0, 1]) {
        const n = Math.hypot(dx, dy, dz) || 1;
        const q = [
          p[0] + (dx * r) / n,
          p[1] + (dy * r) / n,
          p[2] + (dz * r) / n,
        ];
        if (pieces.some((pc) => insideBox(q, pc))) return false;
      }
  return true;
}

describe("stepSub: the eased motion (R11)", () => {
  it("reaches full speed ahead in 10 s and drifts to a stop within 2 s", () => {
    const a = drive(subAt([0, 0, -50], 0, 0), input({ forward: 1 }), 10, open);
    expect(speed(a.s)).toBeGreaterThan(SUB_SPEED_MS * 0.95);
    expect(speed(a.s)).toBeLessThan(SUB_SPEED_MS * 1.05);
    expect(a.s.vx).toBeCloseTo(SUB_SPEED_MS, 2);
    const b = drive(a.s, idle, 2, open);
    expect(speed(b.s)).toBeLessThan(0.05);
  });

  it("goes the way it faces, strafes right at 0.6 m/s and rises at 0.5 m/s", () => {
    const yaw = Math.PI / 2; // facing earth +y
    const f = drive(
      subAt([0, 0, -50], yaw, 0.5),
      input({ forward: 1 }),
      10,
      open
    );
    expect(f.s.vy).toBeCloseTo(SUB_SPEED_MS, 2);
    expect(Math.abs(f.s.vx)).toBeLessThan(1e-6);
    // Level: pitch does not move it up.
    expect(Math.abs(f.s.vz)).toBeLessThan(1e-6);
    const r = drive(subAt([0, 0, -50], yaw, 0), input({ strafe: 1 }), 10, open);
    // Facing +y, right is earth +x.
    expect(r.s.vx).toBeCloseTo(SUB_STRAFE_MS, 2);
    const u = drive(subAt([0, 0, -50], 0, 0), input({ rise: 1 }), 10, open);
    expect(u.s.vz).toBeCloseTo(SUB_RISE_MS, 2);
    expect(u.s.z).toBeGreaterThan(-50 + 4);
  });

  it("never goes above 2 m under the sea", () => {
    let s = subAt([0, 0, -3], 0, 0);
    for (let i = 0; i < 600; i += 1) {
      s = stepSub(s, input({ rise: 1, forward: 1 }), DT, open, i * DT).state;
      expect(s.z).toBeLessThanOrEqual(-SUB_SEA_CLEAR_M + 1e-9);
    }
    expect(s.z).toBeCloseTo(-SUB_SEA_CLEAR_M, 6);
    expect(s.vz).toBeLessThanOrEqual(0);
  });

  it("slides along the floor when driven into it", () => {
    const w = world([], -100);
    const a = drive(
      subAt([0, 0, -97], 0, 0),
      input({ forward: 1, rise: -1 }),
      8,
      w
    );
    expect(a.s.z).toBeGreaterThanOrEqual(-100 + SUB_FLOOR_CLEAR_M - 1e-9);
    expect(a.s.z).toBeCloseTo(-100 + SUB_FLOOR_CLEAR_M, 6);
    expect(a.s.x).toBeGreaterThan(6);
  });

  it("will not go where there is no room under the sea (the shore)", () => {
    const w: SubWorld = {
      pieces: [],
      floorAt: (x) => (x > 5 ? -2.5 : -50),
    };
    const a = drive(subAt([0, 0, -4], 0, 0), input({ forward: 1 }), 15, w);
    expect(a.s.x).toBeLessThanOrEqual(5);
    expect(a.s.z).toBeLessThanOrEqual(-SUB_SEA_CLEAR_M);
  });

  it("slides along the shore when driven at it on a slant", () => {
    const w: SubWorld = {
      pieces: [],
      floorAt: (x) => (x > 5 ? -2.5 : -50),
    };
    // Heading 45° to port of straight at it: it slides along to port.
    const a = drive(
      subAt([0, 0, -4], Math.PI / 4, 0),
      input({ forward: 1 }),
      15,
      w
    );
    expect(a.s.x).toBeLessThanOrEqual(5);
    expect(a.s.x).toBeGreaterThan(4);
    expect(a.s.y).toBeGreaterThan(8);
    expect(a.s.vy).toBeGreaterThan(0.5);
  });

  it("turns and tilts from the drag as walking does, pitch held to 70°", () => {
    const s = subAt([0, 0, -50], 0, 0);
    const t = stepSub(s, input({ lookDx: 100, lookDy: -100 }), DT, open, 0);
    expect(t.state.yaw).toBeCloseTo(-100 * WALK_TURN_PER_PX, 9);
    expect(t.state.pitch).toBeCloseTo(100 * WALK_TURN_PER_PX, 9);
    const up = stepSub(s, input({ lookDy: -1e5 }), DT, open, 0).state;
    expect(up.pitch).toBeCloseTo(SUB_PITCH_LIMIT, 9);
    const down = stepSub(s, input({ lookDy: 1e5 }), DT, open, 0).state;
    expect(down.pitch).toBeCloseTo(-SUB_PITCH_LIMIT, 9);
    expect(SUB_PITCH_LIMIT).toBeCloseTo((70 * Math.PI) / 180, 9);
  });

  it("stays finite with a bad dt and does not move", () => {
    const s = subAt([1, 2, -50], 0, 0);
    for (const dt of [NaN, -1, Infinity]) {
      const t = stepSub(s, input({ forward: 1 }), dt, open, 0).state;
      expect([t.x, t.y, t.z]).toEqual([1, 2, -50]);
    }
  });
});

describe("stepSub: soft collisions (R12)", () => {
  const cases: [string, Partial<BodyPose>][] = [
    ["upright", {}],
    ["on her side (75°)", { roll: (75 * Math.PI) / 180 }],
    ["on her other side (90°)", { roll: -Math.PI / 2 }],
    ["keel up", { roll: Math.PI }],
    ["bow down and turned", { pitch: 0.3, yaw: 1.1 }],
  ];

  it.each(cases)(
    "drives straight at her middle %s for 60 s and ends outside her",
    (_name, more) => {
      const pc = piece(pose(more));
      const w = world([pc]);
      const mid = shipToEarth(pc.pose, [0, 0, 6]);
      // From every side: port, starboard, over, under, ahead.
      for (const dir of [
        [0, 40, 0],
        [0, -40, 0],
        [0, 0, 40],
        [0, 0, -40],
        [80, 0, 6],
        [10, 30, 30],
      ]) {
        const from = shipToEarth(pc.pose, [dir[0], dir[1], 6 + dir[2]]);
        const dx = mid[0] - from[0];
        const dy = mid[1] - from[1];
        const dz = mid[2] - from[2];
        const h = Math.hypot(dx, dy);
        const yaw = h > 1e-6 ? Math.atan2(dy, dx) : 0;
        const rise = Math.abs(dz) > 1 ? Math.sign(dz) : 0;
        const inp = input({ forward: h > 1 ? 1 : 0, rise });
        let s = subAt(from, yaw, 0);
        for (let i = 0; i < 3600; i += 1) {
          s = stepSub(s, inp, DT, w, i * DT).state;
          if (i % 30 === 0)
            expect([dir, sphereClear(at(s), [pc])]).toEqual([dir, true]);
        }
        expect([dir, sphereClear(at(s), [pc])]).toEqual([dir, true]);
        for (const v of at(s)) expect(Number.isFinite(v)).toBe(true);
      }
    }
  );

  it("slides along her side rather than stopping dead", () => {
    const pc = piece(pose());
    const w = world([pc]);
    // At her port side, heading into it at 45° aft-to-forward.
    const s0 = subAt([-30, 15, -194], -Math.PI / 4, 0);
    const a = drive(s0, input({ forward: 1 }), 20, w);
    expect(sphereClear(at(a.s), [pc])).toBe(true);
    expect(a.s.x).toBeGreaterThan(-30 + 8);
  });

  it("keeps out of her deckhouse", () => {
    const pc = piece(pose());
    const w = world([pc]);
    const a = drive(subAt([0, 0, -160], 0, 0), input({ rise: -1 }), 60, w);
    expect(a.s.z).toBeGreaterThanOrEqual(-200 + 20 + SUB_RADIUS_M - 0.05);
    expect(sphereClear(at(a.s), [pc])).toBe(true);
  });

  it("keeps out of only the x a broken part holds", () => {
    // The bow part holds x ≥ 0: aft of that is open water.
    const bow = piece(pose({ part: "bow" }), { fromX: 0 });
    const w = world([bow]);
    const free = drive(subAt([-20, 0, -194], 0, 0), idle, 1, w);
    expect([free.s.x, free.s.y, free.s.z]).toEqual([-20, 0, -194]);
    // Driving forward into the break face stops short of it.
    const a = drive(subAt([-20, 0, -194], 0, 0), input({ forward: 1 }), 40, w);
    expect(a.s.x).toBeLessThanOrEqual(-SUB_RADIUS_M + 0.05);
    expect(sphereClear(at(a.s), [bow])).toBe(true);
  });

  it("is never pushed above the sea or under the floor", () => {
    // Her deck 1 m under the sea: up over it is not a way out.
    const pc = piece(pose({ z: -13 }));
    const w = world([pc], -20);
    const a = drive(
      subAt([0, 30, -6], -Math.PI / 2, 0),
      input({ forward: 1 }),
      60,
      w
    );
    expect(a.s.z).toBeLessThanOrEqual(-SUB_SEA_CLEAR_M + 1e-9);
    expect(a.s.z).toBeGreaterThanOrEqual(-20 + SUB_FLOOR_CLEAR_M - 1e-9);
    expect(sphereClear(at(a.s), [pc])).toBe(true);
  });

  it("bumps on a hit, at most once a second", () => {
    const pc = piece(pose());
    const w = world([pc]);
    // Moving into her port side at full speed, just touching it.
    const touching: SubState = {
      ...subAt([0, 10 + SUB_RADIUS_M + 0.01, -194], -Math.PI / 2, 0),
      vy: -SUB_SPEED_MS,
    };
    const go = input({ forward: 1 });
    const first = stepSub(touching, go, DT, w, 10);
    expect(first.bumped).toBe(true);
    expect(first.state.lastBumpS).toBe(10);
    // A second hit within the second: no thud, and the quiet starts again.
    const thudded = { ...touching, lastBumpS: 10, lastThudS: 10 };
    const soon = stepSub(thudded, go, DT, w, 10.2);
    expect(soon.bumped).toBe(false);
    // Within BUMP_QUIET_S of the thud: the same bump, the wait starts again.
    expect(soon.state.lastBumpS).toBe(10.2);
    expect(soon.state.lastThudS).toBe(10);
    // Later than that: a silent hit does not push the wait on.
    const late = stepSub(thudded, go, DT, w, 10 + BUMP_QUIET_S + 0.1);
    expect(late.bumped).toBe(false);
    expect(late.state.lastBumpS).toBe(10);
    const later = stepSub(thudded, go, DT, w, 11 + 1e-6);
    expect(later.bumped).toBe(true);
    expect(later.state.lastThudS).toBe(11 + 1e-6);

    // Ramming her again and again, faster than once a second, then
    // backing off for 2 s and ramming again: thuds, never closer than a
    // second apart, and fewer than the rams.
    let s = subAt([0, 13, -194], -Math.PI / 2, 0);
    let t = 0;
    const bumps: number[] = [];
    for (let round = 0; round < 2; round += 1) {
      for (let k = 0; k < 8; k += 1) {
        const fwd = drive(s, go, 0.6, w, t);
        const back = drive(fwd.s, input({ forward: -1 }), 0.3, w, fwd.t);
        bumps.push(...fwd.bumps, ...back.bumps);
        s = back.s;
        t = back.t;
      }
      const away = drive(s, input({ forward: -1 }), 2, w, t);
      bumps.push(...away.bumps);
      s = away.s;
      t = away.t;
    }
    expect(bumps.length).toBeGreaterThanOrEqual(2);
    expect(bumps.length).toBeLessThan(16);
    for (let i = 1; i < bumps.length; i += 1)
      expect(bumps[i] - bumps[i - 1]).toBeGreaterThanOrEqual(
        BUMP_EVERY_S - 1e-9
      );
  });

  it("does not bump in open water, and thuds once when kept pushing into her", () => {
    const a = drive(subAt([0, 0, -50], 0, 0), input({ forward: 1 }), 10, open);
    expect(a.bumps).toEqual([]);
    const w = world([piece(pose())]);
    const b = drive(
      subAt([0, 14, -194], -Math.PI / 2, 0),
      input({ forward: 1 }),
      8,
      w
    );
    expect(b.bumps).toHaveLength(1);
  });
});

describe("stepSub: settles against her", () => {
  it("slides along her round side where it meets the floor, not knocking", () => {
    // On her side, her bilge against the floor: driving slantwise along
    // her at the floor, the nearest way off her goes into the floor, so
    // it is slid along the floor instead of a farther one that overshoots.
    const bare = boxShip({
      length: 100,
      beam: 20,
      depth: 12,
      draught: 5,
      kg: 7,
      seaDepthM: -FLOOR,
      compartments: [],
      extra: { superstructure: [] },
    });
    const pc: HullPiece = {
      pose: pose({ z: FLOOR + 6, roll: (-60 * Math.PI) / 180, yaw: 0.2 }),
      spec: bare,
      superstructure: [],
    };
    const w = world([pc]);
    const c = shipToEarth(pc.pose, [0, 0, 6]);
    const s0 = subAt(
      [c[0] - 30 * Math.cos(1), c[1] + 30 * Math.sin(1), FLOOR + 2],
      -1,
      0
    );
    const a = drive(s0, input({ forward: 1, rise: -1 }), 60, w);
    expect(a.bumps.length).toBeLessThanOrEqual(2);
    expect(a.s.z).toBeGreaterThanOrEqual(FLOOR + SUB_FLOOR_CLEAR_M - 1e-9);
  });

  it("left alone against her, it drifts to a stop and never thuds again", () => {
    const pc = piece(pose({ roll: (65 * Math.PI) / 180 }));
    const w = world([pc]);
    // Moving into her side at full speed, then the stick let go.
    const s0: SubState = {
      ...subAt(shipToEarth(pc.pose, [35, 10 + SUB_RADIUS_M + 0.3, 4]), 0, 0),
    };
    const into = shipToEarth(pc.pose, [35, 0, 4]);
    const dx = into[0] - s0.x;
    const dy = into[1] - s0.y;
    const dz = into[2] - s0.z;
    const n = Math.hypot(dx, dy, dz);
    const moving = { ...s0, vx: dx / n, vy: dy / n, vz: dz / n };
    const a = drive(moving, idle, 30, w);
    expect(a.bumps.length).toBeLessThanOrEqual(1);
    expect(speed(a.s)).toBeLessThan(1e-3);
    expect(sphereClear(at(a.s), [pc])).toBe(true);
  });
});

describe("stepSub: never teleports", () => {
  it("a step deep into her ends near where it started, never out her far side", () => {
    // Sitting on the floor, so under her keel is no way out.
    const pc = piece(pose());
    const w = world([pc], -200);
    // Just off her port side (y = 10 m) aft of her deckhouse, low down,
    // moving into her so fast that one step lands past her centreline:
    // her far side is then the nearest way out with room.
    const start: SubState = {
      ...subAt([35, 10 + SUB_RADIUS_M + 0.01, -197], -Math.PI / 2, 0),
      vy: -150,
    };
    const h = 0.25;
    const r = stepSub(start, idle, h, w, 0).state;
    const step = 150 * Math.exp((-3 * h) / 0.8) * h;
    expect(step).toBeGreaterThan(13);
    const moved = Math.hypot(r.x - start.x, r.y - start.y, r.z - start.z);
    expect(moved).toBeLessThanOrEqual(2 * SUB_RADIUS_M + step);
    expect(r.y).toBeGreaterThan(0);
    expect(sphereClear(at(r), [pc])).toBe(true);
  });

  it("deep in her deckhouse from above, it stays clear and close", () => {
    const pc = piece(pose());
    const w = world([pc]);
    const start: SubState = {
      ...subAt([0, 0, -200 + 20 + SUB_RADIUS_M + 0.01], 0, 0),
      vz: -100,
    };
    const r = stepSub(start, idle, 0.25, w, 0).state;
    const step = 100 * Math.exp((-3 * 0.25) / 0.8) * 0.25;
    const moved = Math.hypot(r.x - start.x, r.y - start.y, r.z - start.z);
    expect(moved).toBeLessThanOrEqual(2 * SUB_RADIUS_M + step);
    expect(sphereClear(at(r), [pc])).toBe(true);
  });

  it("placed inside her, it still finds a way out", () => {
    const pc = piece(pose());
    const w = world([pc]);
    const a = drive(subAt([35, 0, -194], 0, 0), idle, 1, w);
    expect(sphereClear(at(a.s), [pc])).toBe(true);
  });
});

describe("subWorld", () => {
  it("gives each part of her lie with its x range and her superstructure, and her floor", () => {
    const tr: SimTrack = {
      frames: [
        {
          t: 0,
          realT: 0,
          bodies: [pose({ part: "stern" }), pose({ part: "bow", x: 80 })],
          water: [],
          waterAboardT: 0,
          trimDeg: 0,
          listDeg: 0,
          power: 0,
          groundedParts: [],
        },
      ],
      events: [],
      outcome: "sank",
      sankAtT: 0,
      brokeAtT: 0,
      breakX: 5,
      endT: 0,
    };
    const w = subWorld(wreckLie(tr, spec), spec);
    expect(w.pieces).toHaveLength(2);
    const stern = w.pieces.find((p) => p.pose.part === "stern");
    const bow = w.pieces.find((p) => p.pose.part === "bow");
    expect(stern?.toX).toBe(5);
    expect(bow?.fromX).toBe(5);
    expect(bow?.superstructure).toBe(spec.superstructure);
    expect(w.floorAt(0, 0)).toBe(FLOOR);
  });
});

describe("slideIntoRoom", () => {
  it("slides a slanting way out along the sea, the level part grown", () => {
    const out: V3 = [0, 0, 0];
    // Up 2 m and 2 m across from 3 m under: the sea keeps it 2 m under.
    expect(slideIntoRoom([0, 0, -3], [2, 0, -1], open, out)).toBe(true);
    expect(out[2]).toBeCloseTo(-SUB_SEA_CLEAR_M, 9);
    expect(out[0]).toBeCloseTo(3, 9);
  });

  it("never turns a nearly straight-up push into a long sideways slide", () => {
    const out: V3 = [0, 0, 0];
    // Up 2.5 m and 0.1 m across: sliding would move it about 38 m.
    expect(slideIntoRoom([0, 0, -3], [0.1, 0, -0.5], open, out)).toBe(false);
    // Just inside the cap: up 1.5 m and 0.4 m across, from 2.5 m under
    // (the slide is about 2.7× the push).
    const e: V3 = [0.4, 0, -1];
    expect(slideIntoRoom([0, 0, -2.5], e, open, out)).toBe(true);
    const push = Math.hypot(0.4, 1.5);
    expect(Math.hypot(out[0], out[1])).toBeLessThanOrEqual(SLIDE_MAX * push);
  });
});

describe("stepSub: odd hulls", () => {
  it("keeps off a hull with no height (her deck edge at her keel)", () => {
    const flat = boxShip({
      length: 100,
      beam: 20,
      depth: 0,
      draught: 0,
      kg: 0,
      seaDepthM: -FLOOR,
      compartments: [],
      extra: { sheerZ: () => 0 },
    });
    const pc: HullPiece = { pose: pose(), spec: flat };
    const a = drive(
      subAt([0, 0, -197], 0, 0),
      input({ rise: -1 }),
      10,
      world([pc])
    );
    for (const v of at(a.s)) expect(Number.isFinite(v)).toBe(true);
    expect(a.s.z).toBeGreaterThanOrEqual(-200 + SUB_RADIUS_M - 0.05);
  });

  it("does no section work for a sub far abeam of her", () => {
    const sheerZ = jest.fn(() => 12);
    const counted = { ...spec, sheerZ };
    const pc: HullPiece = {
      pose: pose(),
      spec: counted,
      superstructure: counted.superstructure,
    };
    const w = world([pc]);
    // Near her once (her reach is worked out once per spec).
    stepSub(subAt([0, 13, -195], 0, 0), idle, DT, w, 0);
    expect(sheerZ).toHaveBeenCalled();
    sheerZ.mockClear();
    drive(subAt([0, 200, -195], 0, 0), input({ forward: 1 }), 1, w);
    drive(subAt([0, 0, -150], 0, 0), input({ forward: 1 }), 1, w);
    expect(sheerZ).not.toHaveBeenCalled();
    // Within her reach it works her section out again.
    stepSub(subAt([0, 11.2, -195], 0, 0), idle, DT, w, 0);
    expect(sheerZ).toHaveBeenCalled();
  });
});
