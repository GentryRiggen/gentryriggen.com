import { paceOf, STEP } from "../drive";
import { dice, TURN } from "../math";
import { makeOpen } from "../open";
import { OPEN_EDGE } from "../regions";
import {
  newSession,
  setWonk,
  stepSession,
  type Session,
  type SessionEvent,
} from "../session";
import type { WonkId } from "../wonk";

const STATS = {
  top: 62,
  turbo: 1.5,
  tank: 3,
  grip: 5.6,
  slip: 0.7,
  drag: 0.7,
  spring: 1.1,
  reach: 13,
};
const world = makeOpen(0.31);
/** With no boxes to make her something else half way. */
const start = (id: WonkId, seed = 0.4): Session => {
  const s = newSession(world, STATS, seed, []);
  for (const b of [...s.play!.boxes, ...s.play!.wonks]) b.wait = 1e9;
  setWonk(s, id);
  return s;
};
const run = (
  s: Session,
  seconds: number,
  input: { yaw?: number; gas?: number; isTurbo?: boolean } = {}
) => {
  const events: SessionEvent[] = [];
  let high = -1e9;
  for (let i = 0; i < seconds / STEP; i += 1) {
    events.push(
      ...stepSession(s, {
        yaw: input.yaw ?? s.drive.yaw,
        gas: input.gas ?? 1,
        isTurbo: input.isTurbo ?? false,
      })
    );
    high = Math.max(high, s.drive.y - world.ground(s.drive.x, s.drive.z));
  }
  return { events, high };
};
const heard = (events: readonly SessionEvent[], what: string) =>
  events.filter((e) => e.kind === "wonk" && e.what === what).length;

describe.each(["carpet", "balloon", "pogo"] as const)("%s", (id) => {
  test.each([0.13, 0.52, 0.87])("goes anywhere, any way (%d)", (seed) => {
    const roll = dice(seed);
    const s = start(id, seed);
    let input = { yaw: 0, gas: 1, isTurbo: false };
    let from = { x: s.drive.x, z: s.drive.z };
    let still = 0;
    for (let i = 0; i < 60 / STEP; i += 1) {
      if (i % 45 === 0)
        input = {
          yaw: roll() * TURN,
          gas: 0.4 + 0.6 * roll(),
          isTurbo: roll() < 0.4,
        };
      stepSession(s, input);
      const { drive: d } = s;
      const up = d.y - world.ground(d.x, d.z);
      still += STEP;
      if (Math.hypot(d.x - from.x, d.z - from.z) > 5) {
        from = { x: d.x, z: d.z };
        still = 0;
      }
      const isFine =
        [d.x, d.y, d.z, d.vx, d.vy, d.vz, d.yaw, d.turn].every(
          Number.isFinite
        ) &&
        Math.hypot(d.x, d.z) < OPEN_EDGE + 1 &&
        up < 190 &&
        (up > -0.1 || d.downT >= 0 || d.ride !== null) &&
        still < 3;
      if (!isFine) throw new Error(JSON.stringify({ i, up, still, d }));
    }
    // Over at any moment, she is a car again and drives off.
    setWonk(s, null);
    const { x, z } = s.drive;
    run(s, 6, { yaw: Math.atan2(-z, -x) });
    const { drive: d } = s;
    expect(Math.hypot(d.x - x, d.z - z)).toBeGreaterThan(15);
    if (!d.isAir && !d.ride)
      expect(d.y).toBeGreaterThan(world.ground(d.x, d.z) - 0.1);
  });
});

test("the carpet climbs on turbo, and comes down with a rush", () => {
  const s = start("carpet");
  run(s, 1);
  expect(s.drive.y - world.ground(s.drive.x, s.drive.z)).toBeGreaterThan(4);
  const pace = paceOf(s.drive);
  const up = run(s, 2.5, { isTurbo: true });
  expect(up.high).toBeGreaterThan(40);
  const down = run(s, 2);
  expect(heard(down.events, "swoop")).toBe(1);
  expect(paceOf(s.drive)).toBeGreaterThan(pace * 1.2);
});

test("the balloon hiccups, whizzes, lies flat and fills up again", () => {
  const s = start("balloon");
  expect(heard(run(s, 6).events, "hic")).toBeGreaterThan(0);
  run(s, 0.1, { isTurbo: true });
  const { events } = run(s, 9);
  for (const what of ["empty", "splat", "pop"])
    expect(heard(events, what)).toBe(1);
  expect(s.wonk!.n.air).toBeGreaterThan(0.9);
});

test("the spring hops by itself, and wound up it goes far higher", () => {
  const s = start("pogo");
  const a = run(s, 4, { gas: 0 });
  expect(heard(a.events, "boing")).toBeGreaterThan(2);
  expect(a.high).toBeLessThan(14);
  // However it is let go of, she comes down on her wheels.
  run(s, 2, { gas: 0, isTurbo: true });
  const b = run(s, 5, { gas: 0 });
  expect(b.high).toBeGreaterThan(60);
  expect(b.events.some((e) => e.kind === "trick" && e.turns === 3)).toBe(true);
});
