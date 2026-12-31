import { STEP } from "../drive";
import { happen, HAPPENINGS, type HappenScene } from "../happen";
import { dice, TURN } from "../math";
import { makeOpen } from "../open";
import { newSession, steerTo, stepSession } from "../session";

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

test.each(HAPPENINGS)("%s happens, and is over in a while", (id) => {
  const roll = dice(0.37);
  const s = newSession(world, STATS, 0.37, []);
  const p = s.play!;
  const go = (yaw: number) => stepSession(s, { yaw, gas: 1, isTurbo: false });
  for (let i = 0; i < 60; i += 1) go(Math.PI);
  let isOn = false;
  for (let i = 0; i < 900 && !isOn; i += 1) {
    go(Math.PI + Math.sin(i / 90));
    const scene: HappenScene = {
      w: world,
      p,
      d: s.drive,
      size: 1,
      isHonk: false,
      driven: [],
      steer: steerTo,
    };
    isOn = happen(scene, id, []);
  }
  expect(isOn).toBe(true);
  let t = 0;
  let yaw = s.drive.yaw;
  let told = 0;
  while (p.happen && t < 60) {
    const [first] = p.happen.cast;
    // Straight at it to begin with, then any way at all.
    if (t < 4) yaw = Math.atan2(first.z - s.drive.z, first.x - s.drive.x);
    else if (Math.round(t / STEP) % 70 === 0) yaw = roll() * TURN;
    told += go(yaw).filter((e) => e.kind === "happen").length;
    t += STEP;
    for (const a of p.happen?.cast ?? [])
      for (const v of [a.x, a.y, a.z, a.yaw, a.pitch, a.roll, a.size])
        if (!Number.isFinite(v)) throw new Error(`${id} ${JSON.stringify(a)}`);
    const { drive: d } = s;
    if (!(d.y > world.ground(d.x, d.z) - 0.1 || d.downT >= 0 || d.ride))
      throw new Error(`${id} put her under the ground`);
  }
  expect(t).toBeLessThan(45);
  expect(t).toBeGreaterThan(4);
  expect(told).toBeGreaterThan(0);
});

test("left alone, one thing after another happens", () => {
  const s = newSession(world, STATS, 0.7, []);
  const seen = new Set<string>();
  for (let i = 0; i < 300 / STEP; i += 1) {
    stepSession(s, {
      yaw: Math.atan2(-s.drive.z, -s.drive.x) + 1.3,
      gas: 1,
      isTurbo: false,
    });
    if (s.play!.happen) seen.add(s.play!.happen.id);
  }
  expect(seen.size).toBeGreaterThan(3);
});
