import {
  driveMap,
  newDrive,
  PEARLS,
  RAMP,
  stepDrive,
  TOP,
  type Drive,
  type DriveEvent,
  type DriveInput,
} from "../drive";
import { seabedVisit } from "../finds";
import { FLOOR_Y } from "../run";

const DT = 1 / 60;
const flat = () => FLOOR_Y;
const map = driveMap(seabedVisit(0.3));
const bare = { ramps: [], pearls: [] };
const go = (d: Drive, s: number, input: Partial<DriveInput>) => {
  const seen: DriveEvent[] = [];
  for (let t = 0; t < s; t += DT)
    seen.push(
      ...stepDrive(
        d,
        DT,
        { yaw: d.yaw, gas: 1, isTurbo: false, ...input },
        flat,
        []
      )
    );
  return seen;
};

describe("driving on the bottom of the sea", () => {
  it("puts every ramp and pearl clear of the finds, for any visit", () => {
    for (let i = 0; i < 60; i += 1) {
      const v = seabedVisit(i / 60);
      const m = driveMap(v);
      expect(m.ramps).toHaveLength(4);
      expect(m.pearls).toHaveLength(PEARLS);
      for (const r of m.ramps)
        for (const t of v.things)
          expect(
            Math.hypot(
              r.x - Math.cos(t.angle) * t.r,
              r.z - Math.sin(t.angle) * t.r
            )
          ).toBeGreaterThan(RAMP.long / 2 + 5);
    }
  });

  it("lands, drives off, turns and stops", () => {
    const d = newDrive(bare, 0);
    go(d, 3, { gas: 0 });
    expect(d.isAir).toBe(false);
    expect(d.y).toBeCloseTo(FLOOR_Y);
    go(d, 3, {});
    expect(Math.hypot(d.vx, d.vz)).toBeGreaterThan(TOP * 0.9);
    go(d, 2, { yaw: Math.PI / 2 });
    expect(d.vz).toBeGreaterThan(TOP * 0.9);
    go(d, 5, { gas: 0 });
    expect(Math.hypot(d.vx, d.vz)).toBeLessThan(1);
  });

  it("jumps a ramp, and turns right over with the turbo on", () => {
    const r = map.ramps[0];
    for (const isTurbo of [false, true]) {
      const d = newDrive({ ramps: [r], pearls: [] }, r.yaw);
      d.x = r.x - Math.cos(r.yaw) * 60;
      d.z = r.z - Math.sin(r.yaw) * 60;
      d.y = FLOOR_Y;
      d.isAir = false;
      d.vy = 0;
      d.vx = Math.cos(r.yaw) * 50;
      d.vz = Math.sin(r.yaw) * 50;
      let most = 0;
      let high = 0;
      const seen: DriveEvent[] = [];
      for (let t = 0; t < 2.8; t += DT) {
        seen.push(...go(d, DT, { isTurbo, yaw: r.yaw }));
        most = Math.max(most, d.flip);
        high = Math.max(high, d.y - FLOOR_Y);
      }
      expect(seen).toContain("jump");
      expect(high).toBeGreaterThan(RAMP.high + 1);
      if (isTurbo) expect(most).toBeGreaterThan(Math.PI * 1.5);
      else expect(most).toBe(0);
    }
  });

  it("goes down the plug hole and is spat out again", () => {
    const d = newDrive(bare, 0);
    go(d, 3, { gas: 0 });
    d.yaw = Math.PI;
    const seen = go(d, 4, {});
    expect(
      seen.filter((e) => e === "hole" || e === "spat").slice(0, 2)
    ).toEqual(["hole", "spat"]);
    go(d, 5, { gas: 0, yaw: 0 });
    expect(d.downT).toBe(-1);
    expect(d.y).toBeCloseTo(FLOOR_Y);
    expect(Math.hypot(d.x, d.z)).toBeGreaterThan(15);
  });

  it("bounces off a rock and never goes through it", () => {
    const d = newDrive(bare, 0);
    go(d, 3, { gas: 0 });
    const rock = { x: 90, z: 0, r: 10 };
    const seen: DriveEvent[] = [];
    for (let t = 0; t < 4; t += DT) {
      seen.push(
        ...stepDrive(d, DT, { yaw: 0, gas: 1, isTurbo: true }, flat, [rock])
      );
      expect(Math.hypot(d.x - rock.x, d.z - rock.z)).toBeGreaterThan(rock.r);
    }
    expect(seen).toContain("bump");
  });
});
