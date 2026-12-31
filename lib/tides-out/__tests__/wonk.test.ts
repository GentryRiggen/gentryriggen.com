import { newDrive, paceOf, STEP } from "../drive";
import { makeOpen } from "../open";
import { newSession, setWonk, stepSession, type Session } from "../session";
import { joyride } from "../testing/wonkBot";
import { WONK_IDS, WONK_S, WONKS } from "../wonk";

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
const fresh = (seed = 0.7): Session => newSession(world, STATS, seed, []);

/** Goes under the ground on purpose. */
const DIGS = ["carrot"];

describe.each(WONK_IDS)("%s", (id) => {
  test("a minute of anything at all does her no harm", () => {
    for (const seed of [0.3, 0.62]) {
      const s = fresh(seed);
      const ride = joyride(s, id, 60, seed);
      if (process.env.SHOW) console.log(id, ride);
      if (!DIGS.includes(id)) expect(ride.under).toBeLessThan(0.6);
      expect(ride.outside).toBeLessThan(0.5);
      expect(ride.stuck).toBeLessThan(3);
      setWonk(s, null);
      expect(s.drive.y).toBeGreaterThan(
        world.ground(s.drive.x, s.drive.z) - 0.05
      );
      // And off she drives, a car again.
      let far = 0;
      for (let t = 0; t < 8; t += STEP) {
        const { x, z } = s.drive;
        stepSession(s, {
          yaw: Math.atan2(-z, -x) + Math.sin(t),
          gas: 1,
          isTurbo: false,
        });
        far += Math.hypot(s.drive.x - x, s.drive.z - z);
      }
      expect(far).toBeGreaterThan(80);
    }
  });

  test("what is said is short, whole and there", () => {
    const { name, on, off } = WONKS[id];
    expect(name.length).toBeLessThan(16);
    for (const line of [...on, ...off]) {
      expect(line).not.toMatch(/[\d$]/);
      expect(line.length).toBeLessThan(90);
    }
  });
});

test("one of the other boxes deals her a wonky car, for a while", () => {
  const s = fresh();
  const box = s.play!.wonks[0];
  s.drive = newDrive(box.x, world.ground(box.x, box.z), box.z, 0);
  const still = { yaw: 0, gas: 0, isTurbo: false };
  const seen = new Set<string>();
  let isOn = 0;
  for (let t = 0; t < WONK_S + 2; t += STEP) {
    for (const e of stepSession(s, still)) seen.add(e.kind);
    if (s.wonk) isOn += STEP;
    // It has gone from under her.
    if (t < STEP) expect(box.wait).toBeGreaterThan(10);
  }
  expect([...seen]).toEqual(
    expect.arrayContaining(["wonkbox", "wonkon", "wonkoff"])
  );
  expect(isOn).toBeGreaterThan(WONK_S - 1);
  expect(s.wonk).toBeNull();
  expect(paceOf(s.drive)).toBeLessThan(200);
});

test("all ten turn up before any turns up again", () => {
  const s = fresh();
  const p = s.play!;
  const got: string[] = [];
  for (let i = 0; i < WONK_IDS.length; i += 1) {
    const box = p.wonks[i % p.wonks.length];
    box.wait = 0;
    s.drive = newDrive(box.x, world.ground(box.x, box.z), box.z, 0);
    for (const e of stepSession(s, { yaw: 0, gas: 0, isTurbo: false }))
      if (e.kind === "wonkbox") got.push(e.id);
  }
  expect(got.sort()).toEqual([...WONK_IDS].sort());
});
