import type { Quaternion, Vector3 } from "three";

/**
 * Where an open parachute streams, in the plane's frame (unit length):
 * away from the air, lifted a little toward the sky (it is a canopy, not a
 * kite). The lift is world up turned into the plane's frame, so on a
 * banked plane the canopy still leans up, not out to one side. `vel` is
 * the plane's world velocity, `conj` the inverse of its rotation (world to
 * plane); `out` is written and returned, `tmp` is scratch.
 */
export function canopyAim(
  vel: { x: number; y: number; z: number },
  conj: Quaternion,
  out: Vector3,
  tmp: Vector3
): Vector3 {
  out.set(-vel.x, -vel.y, -vel.z).add(tmp.set(0, 3, 0));
  out.applyQuaternion(conj);
  if (out.lengthSq() < 1e-6) out.set(0, 1, 0).applyQuaternion(conj);
  return out.normalize();
}
