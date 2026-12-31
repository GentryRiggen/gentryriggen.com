import {
  newDrive,
  STEP,
  stepDrive,
  type DriveInput,
  type Track,
} from "../drive";
import { helm } from "../helm";
import { makeOpen } from "../open";
import { newProgress, statsOf } from "../progress";
import {
  driveAt,
  newSession,
  stepSession,
  type SessionEvent,
} from "../session";
import type { PropId } from "../landmarks";

const world = makeOpen(0.4);
const start = () => newSession(world, statsOf(newProgress()), 0.4, []);
type Game = ReturnType<typeof start>;

function drive(s: Game, seconds: number, input: Partial<DriveInput>) {
  const events: SessionEvent[] = [];
  for (let t = 0; t < seconds; t += STEP)
    events.push(
      ...stepSession(s, {
        yaw: s.drive.yaw,
        gas: 0,
        isTurbo: false,
        isPing: false,
        ...input,
      })
    );
  return events;
}

/** One of these with a clear way up to it, and she on it at speed. */
function before(s: Game, id: PropId) {
  const p = world.props.find(
    (o) =>
      o.id === id &&
      [24, 34, 44].every((far) => world.isFree(o.x - far, o.z, 1)) &&
      // No hump to fly off, over its top.
      [8, 16, 24, 32, 40].every(
        (far) =>
          Math.abs(world.ground(o.x - far, o.z) - world.ground(o.x, o.z)) < 0.5
      )
  )!;
  Object.assign(s.drive, driveAt(world, { x: p.x - 40, z: p.z, yaw: 0 }));
  s.drive.vx = 50;
  return p;
}

describe("whatever is loose", () => {
  it.each(["rock", "crate", "iceblock"] as const)(
    "goes to bits, and she hardly slows down: %s",
    (id) => {
      const s = start();
      const p = before(s, id);
      const got = drive(s, 1, { yaw: 0, gas: 1 });
      expect(got.find((e) => e.kind === "crash")).toMatchObject({ what: id });
      expect(got.some((e) => e.kind === "bump")).toBe(false);
      expect(p.isGone).toBe(true);
      expect(s.drive.vx).toBeGreaterThan(38);
      expect(world.solidsNear(p.x, p.z).some((o) => o.loose === p)).toBe(false);
    }
  );

  it("is whole again once she is far away, and not before", () => {
    const s = start();
    const p = before(s, "rock");
    drive(s, 1, { yaw: 0, gas: 1 });
    drive(s, 26, {});
    expect(p.isGone).toBe(true);
    Object.assign(s.drive, driveAt(world, { x: p.x - 500, z: p.z, yaw: 0 }));
    drive(s, 0.5, {});
    expect(p.isGone).toBe(false);
    expect(world.solidsNear(p.x, p.z).some((o) => o.loose === p)).toBe(true);
  });

  it("is all whole for a new game", () => {
    const s = start();
    const p = before(s, "rock");
    drive(s, 1, { yaw: 0, gas: 1 });
    expect(p.isGone).toBe(true);
    start();
    expect(p.isGone).toBe(false);
    expect(world.broken).toHaveLength(0);
  });
});

describe("a slide", () => {
  const slide = (seconds: number) => {
    const s = start();
    Object.assign(s.drive, driveAt(world, world.start));
    Object.assign(s.drive, { drift: seconds, vx: 0, vz: 0 });
    s.drive.vx = 40 * Math.cos(s.drive.yaw);
    s.drive.vz = 40 * Math.sin(s.drive.yaw);
    return { s, got: drive(s, 0.1, { gas: 1 }) };
  };
  it("lets go with a push, stronger for a longer one", () => {
    expect(slide(1).got).toContainEqual({ kind: "zoom", n: 2 });
    expect(slide(2).got).toContainEqual({ kind: "zoom", n: 3 });
    expect(slide(2).s.drive.push).toBeGreaterThan(1);
  });
  it("is nothing if it was only a turn", () => {
    expect(slide(0.2).got.some((e) => e.kind === "zoom")).toBe(false);
  });
});

describe("steering help", () => {
  /** Nothing for miles but one big post. */
  const post = { x: 60, z: 1, r: 6, h: 40, foot: 0 };
  const flat: Track = {
    ground: () => 0,
    slope: () => 0,
    ice: () => 0,
    ramps: [],
    solidsNear: () => [post],
    pads: [],
    spouts: [],
    hole: null,
    edge: () => null,
  };
  it("takes her round what she would run into", () => {
    const { stats } = start();
    const run = (isHelped: boolean) => {
      const d = newDrive(0, 0, 0, 0);
      d.vx = 45;
      const got: string[] = [];
      for (let t = 0; t < 2.4; t += STEP) {
        const input = { yaw: 0, gas: 1, isTurbo: false };
        if (isHelped) input.yaw = helm(d, flat, input, stats);
        got.push(...stepDrive(d, input, stats, flat).map((e) => e.kind));
      }
      return { isBumped: got.includes("bump"), x: d.x };
    };
    expect(run(false).isBumped).toBe(true);
    expect(run(true).isBumped).toBe(false);
    expect(run(true).x).toBeGreaterThan(80);
  });

  it("leaves a hard turn alone", () => {
    const s = start();
    Object.assign(s.drive, driveAt(world, world.start));
    s.drive.vx = 40;
    const yaw = s.drive.yaw + 2;
    const asked = { yaw, gas: 1, isTurbo: false };
    expect(helm(s.drive, world, asked, s.stats)).toBe(yaw);
  });
});

it("jumps out by itself when it is wedged in", () => {
  const s = start();
  const o = world.marks.flatMap((m) =>
    world.solidsNear(m.x, m.z).filter((q) => !q.loose && q.h > 12)
  )[0];
  Object.assign(s.drive, driveAt(world, { x: o.x - o.r - 4, z: o.z, yaw: 0 }));
  let isOut = false;
  for (let i = 0; i < 4 && !isOut; i += 1) {
    // Held there, as if by walls on every side.
    for (let t = 0; t < 1 && !isOut; t += STEP) {
      s.drive.vx = s.drive.vz = 0;
      isOut = stepSession(s, {
        yaw: 0,
        gas: 1,
        isTurbo: false,
        isPing: false,
      }).some((e) => e.kind === "jump");
    }
  }
  expect(isOut).toBe(true);
});
