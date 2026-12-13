import type { BodyPose } from "@/lib/shipwreck/sim/track";
import {
  aimedHitView,
  levelToThree,
  type ShotContext,
  type V3,
  type View,
} from "../cameraMath";

const pose: BodyPose = {
  part: "whole",
  x: 0,
  y: 0,
  z: -9.8,
  pitch: 0,
  roll: 0,
  yaw: 0,
};

const HIT_X = -20;
const base: View = {
  pos: levelToThree(pose, [HIT_X + 75, -110, 18]),
  target: [0, 9, 0],
};

/** The rammer's bow at the hit on her starboard side, her body lying
 *  back along a course `angleDeg` off the struck ship's (half her
 *  length `half`). */
function rammerAt(angleDeg: number, half: number): { bow: V3; mid: V3 } {
  const a = (angleDeg * Math.PI) / 180;
  const bow = levelToThree(pose, [HIT_X, -14, 5]);
  // Her heading in the level frame: +x forward along the struck ship's
  // course, turned in toward her starboard side (−y).
  const hx = Math.cos(a);
  const hy = -Math.sin(a);
  const mid = levelToThree(pose, [HIT_X - hx * half, -14 - hy * half, 5]);
  return { bow, mid };
}

function gap(p: V3, a: V3, b: V3): number {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const u = Math.max(
    0,
    Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / (dx * dx + dz * dz))
  );
  return Math.hypot(p[0] - (a[0] + u * dx), p[2] - (a[2] + u * dz));
}

function ctx(bow: V3, mid: V3, aimed = true): ShotContext {
  return {
    t: 0,
    wall: 0,
    bodies: [pose],
    breakX: null,
    seaDepthM: 20,
    rammerAt: mid,
    rammerBowAt: bow,
    straightRunIn: true,
    aimed,
  } as ShotContext;
}

describe("aimedHitView (ram mode 2.0)", () => {
  it("leaves a blow that is not aimed as the story's shot", () => {
    const { bow, mid } = rammerAt(25, 120);
    expect(aimedHitView(base, ctx(bow, mid, false), pose, HIT_X, 1)).toBe(base);
  });

  it.each([20, 25, 45, 90, 135, 155, 160])(
    "a %i° blow: three-quarter view, clear of the rammer, looking at the hit",
    (deg) => {
      for (const half of [60, 120, 170]) {
        const { bow, mid } = rammerAt(deg, half);
        const stern: V3 = [2 * mid[0] - bow[0], mid[1], 2 * mid[2] - bow[2]];
        const v = aimedHitView(base, ctx(bow, mid), pose, HIT_X, 1);
        const r = Math.max(100, 2 * half);
        // Out on the struck side (starboard: level y < 0, three z > 0).
        const hit = levelToThree(pose, [HIT_X, 0, 0]);
        expect(v.pos[2] - hit[2]).toBeCloseTo(0.6 * r, 6);
        // At the end away from her stern (square on: ahead).
        const along = v.pos[0] - hit[0];
        expect(Math.abs(along)).toBeCloseTo(0.9 * r, 6);
        const sternAlong = stern[0] - hit[0];
        if (sternAlong > 1) expect(along).toBeLessThan(0);
        else expect(along).toBeGreaterThan(0);
        expect(v.pos[1]).toBeCloseTo(Math.max(8, 0.25 * r), 6);
        expect(v.target).toEqual([hit[0], 5, hit[2]]);
        // Never inside her: well off her line.
        expect(gap(v.pos, bow, stern)).toBeGreaterThan(0.4 * r);
      }
    }
  );
});
