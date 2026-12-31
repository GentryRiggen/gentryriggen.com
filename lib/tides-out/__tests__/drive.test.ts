import { paceOf, STEP, type DriveInput } from "../drive";
import { makeOpen } from "../open";
import { newProgress, statsOf } from "../progress";
import {
  driveAt,
  newSession,
  stepSession,
  type SessionEvent,
} from "../session";
import { trickWord } from "../words";

const world = makeOpen(0.4);
const start = (seed = 0.4) =>
  newSession(world, statsOf(newProgress()), seed, []);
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
        ...input(t),
      })
    );
  return events;
};

describe("driving", () => {
  it("flips off nearly every loose ramp with turbo held in the air, and lands it", () => {
    const w = world;
    let flips = 0;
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
      if (got.some((e) => e.kind === "trick")) flips += 1;
    }
    // A hill just past one or two of them cuts it short.
    expect(flips / w.kickers.length).toBeGreaterThan(0.85);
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

it("has words for a trick", () => {
  expect(trickWord("flip", 2)).toMatch(/\S/);
});
