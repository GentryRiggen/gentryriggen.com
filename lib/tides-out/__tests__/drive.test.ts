import { paceOf, STEP, type DriveInput } from "../drive";
import { statsOf } from "../garage";
import { JOB_IDS, SEA_IDS } from "../ids";
import { jobOf, kindOf, seaOf } from "../jobs";
import { newProgress } from "../progress";
import {
  driveAt,
  newSession,
  startRun,
  stepSession,
  tideAt,
  type SessionEvent,
} from "../session";
import { goalWord, scoreWord, trickWord } from "../words";
import { makeCanyon, makeSea } from "../world";

const start = (seed = 0.4) =>
  newSession(makeSea("coral", seed), statsOf(newProgress()), seed, []);
const drive = (
  s: ReturnType<typeof start>,
  seconds: number,
  input: (t: number) => Partial<DriveInput>
) => {
  const events: SessionEvent[] = [];
  for (let t = 0; t < seconds; t += STEP)
    events.push(
      ...stepSession(s, {
        yaw: s.drive.yaw,
        gas: 0,
        isTurbo: false,
        isPing: false,
        ...input(t),
      })
    );
  return events;
};

describe("driving", () => {
  it("flips off every loose ramp with turbo held in the air, and lands it", () => {
    const w = makeSea("coral", 0.4);
    for (const k of w.kickers) {
      const s = newSession(w, statsOf(newProgress()), 0.4, []);
      const x = k.x - Math.cos(k.yaw) * 45;
      const z = k.z - Math.sin(k.yaw) * 45;
      Object.assign(s.drive, driveAt(w, { x, z, yaw: k.yaw }));
      const got = drive(s, 4, () => ({
        yaw: k.yaw,
        gas: 1,
        isTurbo: s.drive.isAir,
      }));
      expect(got.some((e) => e.kind === "trick")).toBe(true);
    }
  });

  it("isn't driven backwards by a bump", () => {
    const s = start();
    const { drive: d } = s;
    drive(s, 0.5, () => ({}));
    // Thrown straight back at speed, thumb still forward.
    d.vx = -60 * Math.cos(d.yaw);
    d.vz = -60 * Math.sin(d.yaw);
    drive(s, 1.2, () => ({ gas: 1 }));
    expect(d.vx * Math.cos(d.yaw) + d.vz * Math.sin(d.yaw)).toBeGreaterThan(0);
  });

  it("goes down the plug hole and comes back up", () => {
    const s = start();
    Object.assign(
      s.drive,
      driveAt(s.world, { x: s.world.hole!.r + 30, z: 0, yaw: Math.PI })
    );
    const got = drive(s, 6, (t) => ({ yaw: Math.PI, gas: t < 1.5 ? 1 : 0 }));
    expect(got.map((e) => e.kind)).toEqual(
      expect.arrayContaining(["hole", "spat"])
    );
    expect(paceOf(s.drive)).toBeLessThan(200);
    expect(s.drive.y).toBeGreaterThan(-60);
  });
});

describe("jobs", () => {
  it("has goals that go the right way for all thirty", () => {
    for (const id of JOB_IDS) {
      const [a, b, c] = jobOf(id).goals;
      const isLess = ["race", "hunt", "chase"].includes(kindOf(id));
      if (isLess) expect(a > b && b > c).toBe(true);
      else expect(a < b && b < c).toBe(true);
    }
  });

  it("starts every one on its own sea", () => {
    for (const id of JOB_IDS) {
      const sea = seaOf(id);
      const w =
        kindOf(id) === "wave" ? makeCanyon(sea, 0.3) : makeSea(sea, 0.3);
      const s = newSession(w, statsOf(newProgress()), 0.3, []);
      startRun(s, id);
      expect(s.run?.phase).toBe("count");
      stepSession(s, { yaw: 0, gas: 0, isTurbo: false, isPing: false });
      expect(Number.isFinite(s.drive.y)).toBe(true);
    }
  });

  it("puts nothing in the same place twice", () => {
    for (const sea of SEA_IDS) {
      const a = makeSea(sea, 0.21).secrets;
      const b = makeSea(sea, 0.68).secrets;
      expect(a).toHaveLength(4);
      a.forEach((x, i) =>
        expect(Math.hypot(x.x - b[i].x, x.z - b[i].z)).toBeGreaterThan(1)
      );
    }
  });

  it("brings the sea all the way back by the end of a tide", () => {
    expect(tideAt(0, 95)).toBeLessThan(-20);
    expect(tideAt(95, 95)).toBeGreaterThan(30);
  });
});

it("has words for everything", () => {
  for (const id of JOB_IDS) {
    for (const star of [0, 1, 2] as const)
      expect(goalWord(id, star)).toMatch(/\S/);
    expect(scoreWord(id, 12)).toMatch(/12/);
  }
  expect(trickWord("flip", 2)).toMatch(/\S/);
});
