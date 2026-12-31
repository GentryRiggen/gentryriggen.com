import { InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import type { Drive } from "@/lib/tides-out/drive";
import type { CarView } from "../car";

/** Her wheels, once she has no use for them: off they bounce by themselves. */
const LAST_S = 3.4;
const N = 8;

interface Loose {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  rolled: number;
  r: number;
  wide: number;
}

export class LooseWheels {
  mesh: InstancedMesh | null = null;
  private list: Loose[] = [];
  private t = 9;

  /** All of them, off her at once. */
  drop(car: CarView, d: Drive): void {
    this.clear();
    const own = car.tyres;
    if (!own) return;
    const g = own.geometry.clone();
    this.mesh = new InstancedMesh(g, own.material, N);
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    const c = Math.cos(d.yaw);
    const s = Math.sin(d.yaw);
    this.t = 0;
    this.list = car.wheelsAt.slice(0, N).map((w, i) => {
      const side = Math.sign(w.z) || 1;
      const out = 13 + 11 * Math.random();
      const on = (w.isFront ? 1 : -1) * (6 + 14 * Math.random());
      const vx = d.vx * 0.7 + c * on - s * side * out;
      const vz = d.vz * 0.7 + s * on + c * side * out;
      return {
        x: d.x + (c * w.x - s * w.z) * car.size,
        y: d.y,
        z: d.z + (s * w.x + c * w.z) * car.size,
        vx,
        vz,
        vy: 20 + 14 * Math.random() + i,
        yaw: Math.atan2(vz, vx),
        rolled: 0,
        r: w.r * car.size,
        wide: w.w * car.size,
      };
    });
  }

  update(dt: number, ground: (x: number, z: number) => number): void {
    if (!this.mesh) return;
    this.t += dt;
    if (this.t > LAST_S) {
      this.clear();
      return;
    }
    // Gone with a wobble and a shrink.
    const k = Math.min(1, (LAST_S - this.t) / 0.35);
    this.list.forEach((w, i) => {
      w.vy -= 62 * dt;
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.z += w.vz * dt;
      const floor = ground(w.x, w.z);
      if (w.y < floor) {
        w.y = floor;
        w.vy = w.vy < -9 ? -0.62 * w.vy : 0;
      }
      w.rolled -= (Math.hypot(w.vx, w.vz) * dt) / w.r;
      w.yaw += 0.5 * dt * (i % 2 ? 1 : -1);
      Q.setFromAxisAngle(UP, -w.yaw).multiply(
        Q2.setFromAxisAngle(OUT, w.rolled)
      );
      const r = w.r * k;
      this.mesh!.setMatrixAt(
        i,
        M.compose(P.set(w.x, w.y + r, w.z), Q, S.set(r, r, w.wide * k))
      );
    });
    this.mesh.count = this.list.length;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  clear(): void {
    if (!this.mesh) return;
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.dispose();
    this.mesh = null;
  }
}
const UP = new Vector3(0, 1, 0);
const OUT = new Vector3(0, 0, 1);
const M = new Matrix4();
const P = new Vector3();
const S = new Vector3();
const Q = new Quaternion();
const Q2 = new Quaternion();
