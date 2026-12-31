import { Matrix4, Quaternion, Vector3, type Object3D } from "three";
import { paceOf, type Drive } from "@/lib/tides-out/drive";
import { ease, turnTo } from "@/lib/tides-out/math";
import { frameAt, type Path } from "@/lib/tides-out/rides";

/** Puts a thing on the ground the way it goes: yaw, then the slope. */
const UP = new Vector3(0, 1, 0);
const F = new Vector3();
const R = new Vector3();
const U = new Vector3();
const Q = new Quaternion();
const Q2 = new Quaternion();
const X = new Vector3(1, 0, 0);
const Z = new Vector3(0, 0, 1);
const M = new Matrix4();

/** How anything on wheels sits: its slope eased in, its trick on top. */
export class Pose {
  private readonly tilt = new Quaternion();
  private lastYaw = 0;
  lean = 0;
  /** How hard she is turning. */
  rate = 0;

  set(
    o: Object3D,
    d: Drive,
    ground: (x: number, z: number, y: number) => number,
    dt: number,
    path: Path | null = null,
    size = 1
  ): void {
    if (path && d.ride) {
      // Stuck to the track, whichever way up that is.
      const f = frameAt(path, d.ride.s);
      F.set(f.wx, f.wy, f.wz).normalize();
      U.set(f.ux, f.uy, f.uz);
      R.crossVectors(F, U).normalize();
      U.crossVectors(R, F);
      Q.setFromRotationMatrix(M.makeBasis(F, U, R));
      this.tilt.identity();
      o.quaternion.slerp(Q, ease(26, dt));
      o.position.set(d.x, d.y, d.z);
      this.lastYaw = d.yaw;
      this.rate = this.lean = 0;
      return;
    }
    // The lie of the land under the wheels.
    if (d.isAir) U.copy(UP);
    else {
      const c = Math.cos(d.yaw);
      const s = Math.sin(d.yaw);
      const k = Math.max(0.8, size);
      const a = ground(d.x + c * 3 * k, d.z + s * 3 * k, d.y + 2);
      const b = ground(d.x - c * 3 * k, d.z - s * 3 * k, d.y + 1);
      const l = ground(d.x - s * 2.5 * k, d.z + c * 2.5 * k, d.y + 1);
      const r = ground(d.x + s * 2.5 * k, d.z - c * 2.5 * k, d.y + 1);
      F.set(c * 6 * k, a - b, s * 6 * k);
      R.set(-s * 5 * k, l - r, c * 5 * k);
      U.crossVectors(R, F).normalize();
      if (U.y < 0.5) U.copy(UP);
    }
    Q.setFromUnitVectors(UP, U);
    this.tilt.slerp(Q, ease(d.isAir ? 2.5 : 14, dt));
    Q.setFromAxisAngle(UP, -d.yaw);
    o.quaternion.copy(this.tilt).multiply(Q);
    if (d.isAir && d.turn === 0) {
      // Nose up as she goes, down as she comes.
      Q.setFromAxisAngle(Z, Math.max(-0.45, Math.min(0.4, d.vy * 0.011)));
      o.quaternion.multiply(Q);
    }
    this.rate +=
      (turnTo(this.lastYaw, d.yaw) / Math.max(dt, 0.008) - this.rate) *
      ease(14, dt);
    this.lastYaw = d.yaw;
    const pace = paceOf(d);
    this.lean +=
      (Math.max(-3, Math.min(3, this.rate)) * Math.min(1, pace / 50) * 0.075 -
        this.lean) *
      ease(7, dt);
    Q2.setFromAxisAngle(X, this.lean);
    o.quaternion.multiply(Q2);
    if (d.turn !== 0) {
      Q.setFromAxisAngle(d.trick === "roll" ? X : Z, d.turn);
      o.quaternion.multiply(Q);
      // Round her own middle, not round her wheels.
      const mid = 2.2 * size;
      F.set(0, mid, 0).applyQuaternion(o.quaternion);
      o.position.set(d.x - F.x, d.y + mid - F.y, d.z - F.z);
    } else o.position.set(d.x, d.y, d.z);
  }
}
