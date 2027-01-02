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
/** From further off than this it is the whole house that you look at. */
const HOUSE = 5;
/** So far from a wall it stays, and so far over you it looks (`isAhead`). */
const IN = 0.16;
const AHEAD = 0.42;
const NEAR_BY = 3.4;
/** All of Gran's living room and hall. */
const HOME = { far: 8.6, turn: -0.3, tilt: 0.66 };
/** How quickly it goes where a hand sends it, and how it swoops in or out. */
const QUICK = 16;
const SWOOP = 5.5;
/** How it looks for a way over what it is behind. */
const RISE = 0.09;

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
  private fast = QUICK;
  isMoving = false;
  /**
   * Close by, it stays within the walls and looks over your head at what is
   * ahead of you: for a place where you get about.
   */
  isAhead = false;
  /** Is there something between you and there? */
  isBehind: (from: Vector3) => boolean = () => false;
  /** How much higher it is than you asked, to look over the sofa. */
  private lift = 0;
  private lifted = 0;

  /** As far off as there is, and as far as the whole house. */
  private readonly most: number;

  private readonly room: Room["bounds"];

  constructor({ bounds: b, view }: Room) {
    this.room = b;
    this.whole.set((b.x0 + b.x1) / 2, 0.75, (b.z0 + b.z1) / 2);
    if (view) this.whole.set(...view.at);
    this.most = view?.most ?? FURTHEST;
    this.home = view ?? HOME;
  }
  /** Where all of it is seen from. */
  readonly home: { far: number; turn: number; tilt: number };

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

  /** Where it will be, once it is there. */
  get wanted(): { turn: number; tilt: number; far: number } {
    return { ...this.to };
  }

  by(turn: number, tilt: number): void {
    this.fast = QUICK;
    this.to.turn += turn;
    this.to.tilt = Math.max(LOW, Math.min(HIGH, this.to.tilt + tilt));
  }
  zoom(times: number): void {
    this.to.far = Math.max(
      this.least,
      Math.min(this.most, this.to.far * times)
    );
  }
  go(to: Partial<Orbit["to"]>, isNow = false): void {
    Object.assign(this.to, to);
    this.fast = SWOOP;
    if (isNow) Object.assign(this, this.to);
  }

  private from(tilt: number, to: Vector3): Vector3 {
    const sin = Math.sin(this.turn);
    const cos = Math.cos(this.turn);
    let flat = Math.cos(tilt) * this.far;
    let up = Math.sin(tilt) * this.far;
    if (this.isAhead) {
      const { x0, x1, z0, z1 } = this.room;
      const x =
        (sin > 0 ? x1 - IN - this.at.x : this.at.x - x0 - IN) / Math.abs(sin);
      const z =
        (cos > 0 ? z1 - IN - this.at.z : this.at.z - z0 - IN) / Math.abs(cos);
      const most = Math.max(0.1, Math.min(x, z));
      const near = 1 - smooth(NEAR_BY, HOUSE, this.far);
      const k = 1 + (Math.min(1, most / flat) - 1) * near;
      flat *= k;
      up *= k;
    }
    return to.set(
      this.at.x + sin * flat,
      Math.max(0.04, this.at.y + up),
      this.at.z + cos * flat
    );
  }

  /** Over the top of what it would be behind, if that is any better. */
  private rise(): number {
    if (this.far > HOUSE) return 0;
    for (let t = this.to.tilt; t < HIGH; t += RISE)
      if (!this.isBehind(this.from(t, this.spot))) return t - this.to.tilt;
    return 0;
  }
  private readonly spot = new Vector3();

  /**
   * Follows its own way there; true while it is still going. While you are
   * being moved it doesn't look for a better place: your finger is on it.
   */
  update(dt: number, isHeld = false): boolean {
    const k = 1 - Math.exp(-dt * this.fast);
    const { to } = this;
    const gap =
      Math.abs(to.turn - this.turn) +
      Math.abs(to.tilt - this.tilt) +
      Math.abs(to.far - this.far) / this.far +
      Math.abs(this.lift - this.lifted);
    this.turn += (to.turn - this.turn) * k;
    this.tilt += (to.tilt - this.tilt) * k;
    this.far += (Math.max(this.least, to.far) - this.far) * k;
    // A narrow screen can't show all of the house: then keep to your end of it.
    const wide = 0.2 + 0.8 * smooth(0.45, 1.3, this.camera.aspect);
    const out =
      smooth(4.5, Math.max(8.5, this.home.far * 0.95), this.far) * wide;
    this.at.lerpVectors(this.focus, this.whole, out);
    if (!isHeld) this.lift = this.rise();
    this.lifted += (this.lift - this.lifted) * (1 - Math.exp(-dt * 7));
    const { camera } = this;
    this.from(Math.min(HIGH, this.tilt + this.lifted), camera.position);
    camera.near = Math.max(0.01, Math.min(0.12, this.far * 0.05));
    camera.updateProjectionMatrix();
    const over = this.isAhead ? 1 - smooth(NEAR_BY, HOUSE, this.far) : 0;
    camera.lookAt(this.at.x, this.at.y + AHEAD * over, this.at.z);
    camera.updateMatrixWorld();
    if (gap < 0.02) this.fast = QUICK;
    this.isMoving = gap > 0.0006;
    return this.isMoving;
  }
}
