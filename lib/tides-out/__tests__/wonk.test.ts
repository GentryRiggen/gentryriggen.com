import { newDrive, paceOf, STEP, type DriveInput } from "../drive";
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
      expect(ride.stuck).toBeLessThan(5);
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

/** Out in the open for a while; `input` says what is held, and when. */
function run(
  s: Session,
  seconds: number,
  input: (t: number) => Partial<DriveInput>
) {
  const told: string[] = [];
  let top = 0;
  for (let t = 0; t < seconds; t += STEP) {
    for (const e of stepSession(s, {
      yaw: Math.PI,
      gas: 1,
      isTurbo: false,
      ...input(t),
    }))
      if (e.kind === "wonk") told.push(e.what);
    top = Math.max(top, s.drive.y - world.ground(s.drive.x, s.drive.z));
  }
  return { told, top };
}

test("legs: she runs, she leaps, and she does her squats", () => {
  const s = fresh();
  // No box on her way to make her something else.
  for (const b of s.play!.wonks) b.wait = 1e9;
  setWonk(s, "legs");
  const leap = run(s, 6, (t) => ({
    // Out over the open sand, not into the loop.
    yaw: 2.5,
    isTurbo: t > 3 && t < 3.2,
  }));
  expect(leap.told.filter((x) => x === "step").length).toBeGreaterThan(6);
  expect(leap.told).toEqual(expect.arrayContaining(["leap", "tada"]));
  expect(leap.top).toBeGreaterThan(20);
  expect(run(s, 9, () => ({ gas: 0 })).told).toContain("squat");
});

test("the snail is hopeless, and then it isn't", () => {
  const s = fresh();
  setWonk(s, "snail");
  run(s, 2, () => ({}));
  expect(paceOf(s.drive)).toBeLessThan(26);
  let fastest = 0;
  const spin = run(s, 5, () => {
    fastest = Math.max(fastest, paceOf(s.drive));
    return { isTurbo: true };
  });
  expect(fastest).toBeGreaterThan(95);
  expect(spin.told).toEqual(expect.arrayContaining(["in", "go"]));
  expect(run(s, 1.5, () => ({})).told).toContain("out");
});

test("the gnomes throw her up, and are there when she comes down", () => {
  const s = fresh();
  setWonk(s, "gnomes");
  const toss = run(s, 16, (t) => ({ isTurbo: t > 1 }));
  expect(toss.top).toBeGreaterThan(30);
  expect(toss.told).toEqual(
    expect.arrayContaining(["hup", "toss", "aah", "catch", "splat"])
  );
});
