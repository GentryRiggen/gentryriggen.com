import { Quaternion, Vector3 } from "three";
import { canopyAim } from "../look/canopyAim";

/** The canopy's direction in the world, for a plane at `rot` moving at `vel`. */
function worldAim(rot: Quaternion, vel: Vector3): Vector3 {
  const conj = rot.clone().invert();
  const local = canopyAim(vel, conj, new Vector3(), new Vector3());
  return local.applyQuaternion(rot);
}

describe("canopyAim: where the open parachute streams", () => {
  it("level and slow, it streams back and up", () => {
    const d = worldAim(new Quaternion(), new Vector3(5, 0, 0));
    expect(d.x).toBeLessThan(0);
    expect(d.y).toBeGreaterThan(0);
  });

  it("banked over, it still leans up into the sky, not out to the side", () => {
    // Rolled 80 degrees about the nose (x).
    const rot = new Quaternion().setFromAxisAngle(
      new Vector3(1, 0, 0),
      (80 * Math.PI) / 180
    );
    const level = worldAim(new Quaternion(), new Vector3(5, 0, 0));
    const banked = worldAim(rot, new Vector3(5, 0, 0));
    expect(banked.y).toBeCloseTo(level.y, 5);
    expect(Math.abs(banked.z)).toBeLessThan(1e-6);
  });
});
