import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { HALF } from "@/lib/floodgate/grid";
import type { Valley } from "@/lib/floodgate/types";

/**
 * The eye on the block. It goes round a point on the ground; it can come right
 * down to the water, never under the ground, never far off. Everything eases.
 */

/** A long lens makes it look small and near, like a model. */
const FOV = 26;
const LOW = 0.2;
const HIGH = 1.36;
const NEAREST = 20;
/** Room for the title above and the tools below, in CSS pixels. */
const ABOVE = 58;
const BELOW = 98;

const V = new Vector3();

interface Pose {
  yaw: number;
  pitch: number;
  far: number;
  x: number;
  z: number;
}

export class Eye {
  readonly camera = new PerspectiveCamera(FOV, 1, 2, 2400);
  private readonly now: Pose = { yaw: 0, pitch: 0.8, far: 200, x: 0, z: 0 };
  private readonly want: Pose = { yaw: 0, pitch: 0.8, far: 200, x: 0, z: 0 };
  private readonly home: Pose = { yaw: 0, pitch: 0.8, far: 200, x: 0, z: 0 };
  /** Left over from a flick. */
  private spin = 0;
  private w = 1;
  private h = 1;
  private y = 5;
  private skyline: readonly Vector3[] = [];
  private slide = 0;
  private shake = 0;
  private t = 0;
  isCalm = false;

  /** `skyline`: places on top of the block that have to be in the picture. */
  open(v: Valley, skyline: readonly Vector3[]): void {
    this.skyline = skyline;
    Object.assign(this.home, {
      yaw: v.view.yaw,
      pitch: v.view.pitch,
      x: v.view.x,
      z: v.view.z,
    });
    this.fit();
    Object.assign(this.want, this.home);
    Object.assign(this.now, this.home);
    this.spin = 0;
    this.shake = 0;
  }

  resize(w: number, h: number): void {
    const isHome = Math.abs(this.want.far - this.home.far) < 1;
    this.w = w;
    this.h = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.fit();
    if (isHome) {
      this.want.far = this.home.far;
      this.now.far = this.home.far;
    }
  }

  /** The whole block, between the bars, whatever the shape of the screen. */
  private fit(): void {
    const { h, home, camera: c } = this;

    const above = Math.min(ABOVE, h * 0.12);
    const below = Math.min(BELOW, h * 0.18);
    const tall = (h - above - below) / h;
    const see = (far: number) => {
      this.place({ ...home, far }, 2);
      let [l, r, t, b] = [1, -1, -1, 1];
      for (const p of this.skyline) {
        V.copy(p).project(c);
        l = Math.min(l, V.x);
        r = Math.max(r, V.x);
        b = Math.min(b, V.y);
        t = Math.max(t, V.y);
      }
      return { l, r, t, b };
    };
    this.slide = 0;
    let [near, off] = [60, 900];
    for (let i = 0; i < 22; i += 1) {
      const mid = (near + off) / 2;
      const { l, r, t, b } = see(mid);
      const isIn = Math.max(-l, r) < 0.965 && t - b < 2 * tall * 0.985;
      if (isIn) off = mid;
      else near = mid;
    }
    home.far = off;
    const { t, b } = see(off);
    // Its middle goes to the middle of what the bars leave.
    this.slide = (below - above) / h - (t + b) / 2;
  }

  private place(p: Pose, y: number): void {
    const c = this.camera;
    const flat = Math.cos(p.pitch) * p.far;
    c.position.set(
      p.x + Math.sin(p.yaw) * flat,
      y + Math.sin(p.pitch) * p.far,
      p.z + Math.cos(p.yaw) * flat
    );
    c.up.set(0, 1, 0);
    c.lookAt(p.x, y, p.z);
    c.updateMatrixWorld();
    // Slides the picture up or down without turning the eye.
    c.updateProjectionMatrix();
    const k = MathUtils.clamp((p.far - 40) / (this.home.far - 40), 0, 1);
    c.projectionMatrix.elements[9] = -this.slide * k;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }

  turn(yaw: number, pitch: number): void {
    const { want } = this;
    want.yaw += yaw;
    want.pitch = MathUtils.clamp(want.pitch + pitch, LOW, HIGH);
    this.spin = this.isCalm ? 0 : yaw;
  }
  /** Held still, or let go: `isHeld` stops what was left of a flick. */
  still(): void {
    this.spin = 0;
  }

  /** `by` under 1 comes nearer, towards `x`, `z`. */
  zoom(by: number, x?: number, z?: number): void {
    const { want } = this;
    const from = want.far;
    want.far = MathUtils.clamp(from * by, NEAREST, this.home.far * 1.12);
    const k = 1 - want.far / from;
    if (x !== undefined && z !== undefined && k > 0) {
      want.x += (x - want.x) * k;
      want.z += (z - want.z) * k;
    }
    this.keepIn();
  }
  slideBy(x: number, z: number): void {
    this.want.x += x;
    this.want.z += z;
    this.keepIn();
  }
  /** The further off, the nearer the middle it looks. */
  private keepIn(): void {
    const { want, home } = this;
    const free =
      MathUtils.clamp(1.15 - want.far / home.far, 0, 1) * HALF * 1.05;
    want.x = MathUtils.clamp(want.x, home.x - free, home.x + free);
    want.z = MathUtils.clamp(want.z, home.z - free, home.z + free);
  }

  /** `near`: how much of the block to see, 1 all of it, 0.3 close by. */
  lookAt(x: number, z: number, near = 0.42): void {
    this.want.far = Math.max(NEAREST, this.home.far * near);
    this.want.x = x;
    this.want.z = z;
    this.keepIn();
  }
  lookAll(): void {
    const { yaw } = this.want;
    Object.assign(this.want, this.home);
    // The short way round.
    const turns = Math.round((yaw - this.home.yaw) / (Math.PI * 2));
    this.want.yaw += turns * Math.PI * 2;
  }
  jolt(much: number): void {
    if (!this.isCalm) this.shake = Math.min(1, Math.max(this.shake, much));
  }

  update(
    dt: number,
    isShow: boolean,
    isHeld: boolean,
    top: (x: number, z: number) => number
  ): void {
    const { now, want } = this;
    this.t += dt;
    if (isShow) {
      want.yaw += dt * (this.isCalm ? 0.02 : 0.06);
      want.far = this.home.far * 0.97;
    } else if (!isHeld && Math.abs(this.spin) > 1e-5) {
      want.yaw += this.spin;
      this.spin *= Math.exp(-dt * 5);
    }
    const k = 1 - Math.exp(-dt * (isHeld ? 22 : 7));
    for (const key of ["yaw", "pitch", "far", "x", "z"] as const)
      now[key] += (want[key] - now[key]) * k;
    const near = MathUtils.clamp(1 - now.far / this.home.far, 0, 1);
    const y = top(now.x, now.z) * near + 2 * (1 - near);
    this.y += (y - this.y) * (1 - Math.exp(-dt * 3));
    this.place(now, this.y);
    const c = this.camera;
    const floor =
      Math.max(
        top(c.position.x, c.position.z),
        top(
          c.position.x - Math.sin(now.yaw) * 4,
          c.position.z - Math.cos(now.yaw) * 4
        )
      ) + 2.6;
    if (c.position.y < floor) {
      c.position.y = floor;
      c.lookAt(now.x, this.y, now.z);
      c.updateMatrixWorld();
    }
    this.shake *= Math.exp(-dt * 5);
    if (this.shake > 0.01) {
      const s = this.shake * this.shake * now.far * 0.006;
      c.position.x += Math.sin(this.t * 71) * s;
      c.position.y += Math.sin(this.t * 83 + 1) * s;
      c.updateMatrixWorld();
    }
  }

  /** How far off it is, 1 for the whole block. */
  get share(): number {
    return this.now.far / this.home.far;
  }
}
