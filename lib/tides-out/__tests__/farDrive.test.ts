import { STEP } from "../drive";
import { FAR_LANDMARKS, FOOTPRINTS } from "../landmarks";
import { makeOpen } from "../open";
import { newSession, stepSession } from "../session";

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

test.each(Object.values(FAR_LANDMARKS).flat())(
  "%s: straight up each of its ramps she comes to the top, and off it",
  (id) => {
    const m = world.marks.find((o) => o.id === id)!;
    const cos = Math.cos(m.yaw);
    const sin = Math.sin(m.yaw);
    for (const r of FOOTPRINTS[id].ramps) {
      if (r.high === 0) continue;
      const s = newSession(world, STATS, 0.7, []);
      const yaw = m.yaw + r.yaw;
      const back = r.long / 2 + 40;
      const x = m.x + r.x * cos - r.z * sin - Math.cos(yaw) * back;
      const z = m.z + r.x * sin + r.z * cos - Math.sin(yaw) * back;
      const y = world.ground(x, z);
      Object.assign(s.drive, { x, z, y, yaw, vx: 0, vz: 0 });
      let top = 0;
      for (let t = 0; t < 5; t += STEP) {
        stepSession(s, { yaw, gas: 1, isTurbo: false });
        const d = s.drive;
        const u = (d.x - x) * Math.cos(yaw) + (d.z - z) * Math.sin(yaw);
        if (u > back) top = Math.max(top, d.y - m.foot);
      }
      expect(top).toBeGreaterThan(r.high + (r.base ?? 0) - 1);
    }
  }
);
