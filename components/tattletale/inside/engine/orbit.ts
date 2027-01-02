import { PerspectiveCamera, Vector3 } from "three";
import type { Room } from "@/lib/tattletale/inside/types";

/**
 * The camera you hold: it goes round you, and right up close. Far away it
 * looks at the whole room instead, with the near walls taken off.
 */

export const FOV = 38;
const NEAREST = 0.22;
const FURTHEST = 9.5;
const LOW = -0.12;
const HIGH = 1.45;

const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export class Orbit {
  readonly camera = new PerspectiveCamera(FOV, 1, 0.05, 40);
  turn = -0.12;
  tilt = 0.42;
  far = 3.4;
  /** What it goes round. */
  readonly focus = new Vector3();
  private readonly at = new Vector3();
  private readonly whole = new Vector3();
  /** Where it is on its way to. */
  private to = { turn: -0.12, tilt: 0.42, far: 3.4 };
  private least = NEAREST;
  isMoving = false;

  constructor({ bounds: b }: Room) {
    this.whole.set((b.x0 + b.x1) / 2, 0.75, (b.z0 + b.z1) / 2);
  }

  resize(w: number, h: number): void {
    this.camera.aspect = w / h;
    // Upright, a picture is narrow: open it up, so that as much is in it.
    this.camera.fov = w < h ? FOV * 1.3 : FOV;
    this.camera.updateProjectionMatrix();
  }

  /** Nearer than this you would be inside of it. */
  size(half: number): void {
    this.least = NEAREST + half;
  }

  by(turn: number, tilt: number): void {
    this.to.turn += turn;
    this.to.tilt = Math.max(LOW, Math.min(HIGH, this.to.tilt + tilt));
  }
  zoom(times: number): void {
    this.to.far = Math.max(this.least, Math.min(FURTHEST, this.to.far * times));
  }
  go(to: Partial<Orbit["to"]>, isNow = false): void {
    Object.assign(this.to, to);
    if (isNow) Object.assign(this, this.to);
  }

  /** Follows its own way there; true while it is still going. */
  update(dt: number): boolean {
    const k = 1 - Math.exp(-dt * 16);
    const { to } = this;
    const gap =
      Math.abs(to.turn - this.turn) +
      Math.abs(to.tilt - this.tilt) +
      Math.abs(to.far - this.far) / this.far;
    this.turn += (to.turn - this.turn) * k;
    this.tilt += (to.tilt - this.tilt) * k;
    this.far += (Math.max(this.least, to.far) - this.far) * k;
    const out = smooth(4.5, 8.5, this.far);
    this.at.lerpVectors(this.focus, this.whole, out);
    const flat = Math.cos(this.tilt) * this.far;
    const { camera } = this;
    camera.position.set(
      this.at.x + Math.sin(this.turn) * flat,
      Math.max(0.04, this.at.y + Math.sin(this.tilt) * this.far),
      this.at.z + Math.cos(this.turn) * flat
    );
    camera.near = Math.max(0.01, Math.min(0.12, this.far * 0.05));
    camera.updateProjectionMatrix();
    camera.lookAt(this.at);
    camera.updateMatrixWorld();
    this.isMoving = gap > 0.0006;
    return this.isMoving;
  }
}
