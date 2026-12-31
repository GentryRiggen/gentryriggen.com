import {
  FAR_LANDMARKS,
  FOOTPRINTS,
  HOME_LANDMARKS,
  LANDMARK_IDS,
  SEA_LANDMARKS,
  THROUGHS,
  type LandmarkId,
} from "../landmarks";
import type { Ramp } from "../shapes";

/** The middle of the buggy comes no nearer than this to a solid. */
const CAR_R = 3.4;
const rise = (r: Ramp, k: number) =>
  (r.base ?? 0) + r.high * (0.55 * k * k + 0.45 * k);

describe("the landmarks' footprints", () => {
  it("has every landmark in a sea, once", () => {
    const all = [
      ...HOME_LANDMARKS,
      ...Object.values(SEA_LANDMARKS).flat(),
      ...Object.values(FAR_LANDMARKS).flat(),
    ];
    expect([...all].sort()).toEqual([...LANDMARK_IDS].sort());
  });

  it.each(LANDMARK_IDS)("%s keeps inside its circle", (id) => {
    const f = FOOTPRINTS[id];
    for (const s of f.solids)
      expect(Math.hypot(s.x, s.z) + s.r).toBeLessThanOrEqual(f.r);
    for (const r of f.ramps)
      for (const u of [-1, 1])
        for (const w of [-1, 1]) {
          const [a, b] = [(u * r.long) / 2, (w * r.wide) / 2];
          const [c, s] = [Math.cos(r.yaw), Math.sin(r.yaw)];
          expect(
            Math.hypot(r.x + a * c - b * s, r.z + a * s + b * c)
          ).toBeLessThanOrEqual(f.r);
        }
  });

  it.each(LANDMARK_IDS)("%s has ramps that can be driven up", (id) => {
    const f = FOOTPRINTS[id];
    for (const r of f.ramps) {
      expect(r.wide).toBeGreaterThanOrEqual(12);
      expect(Math.atan2(r.high, r.long)).toBeLessThanOrEqual(
        (25 * Math.PI) / 180
      );
      const [c, s] = [Math.cos(r.yaw), Math.sin(r.yaw)];
      const place = (u: number, w: number) => ({
        x: r.x + u * c - w * s,
        z: r.z + u * s + w * c,
      });
      const side = r.wide / 2 - CAR_R;
      for (let k = 0; k <= 1; k += 0.02)
        for (const w of [-side, 0, side]) {
          const p = place((k - 0.5) * r.long, w);
          for (const o of f.solids)
            if (Math.hypot(p.x - o.x, p.z - o.z) < o.r + CAR_R)
              expect(rise(r, k)).toBeGreaterThanOrEqual(o.h);
        }
      // A deck is reached from the end of another.
      if (r.base) {
        const low = place(-r.long / 2, 0);
        const from = f.ramps.some((o) => {
          const x = o.x + (Math.cos(o.yaw) * o.long) / 2;
          const z = o.z + (Math.sin(o.yaw) * o.long) / 2;
          return (
            o !== r &&
            Math.hypot(x - low.x, z - low.z) < 2 &&
            Math.abs(rise(o, 1) - r.base!) < 3
          );
        });
        expect(from).toBe(true);
      }
    }
  });

  it.each(Object.keys(THROUGHS) as LandmarkId[])(
    "%s can be driven through",
    (id) => {
      for (const t of THROUGHS[id]!)
        for (let u = -0.5; u <= 0.5; u += 0.01) {
          const x = t.x + Math.cos(t.yaw) * u * t.long;
          const z = t.z + Math.sin(t.yaw) * u * t.long;
          for (const s of FOOTPRINTS[id].solids)
            expect(Math.hypot(x - s.x, z - s.z)).toBeGreaterThan(s.r + 4.2);
        }
    }
  );
});
