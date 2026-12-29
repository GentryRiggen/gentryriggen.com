import type { BodyPose } from "../sim/track";
import { TUB } from "./tub";

/**
 * The 2D bath's sums (1.95), all in centimetres: x along the tub, y up from
 * the full bath's top. The 3D bath seen dead on from the side: her poses
 * flattened, and a top that is a row of springs, so it can be stirred.
 */

/** One part of her from the side. */
export interface FlatPose {
  part: BodyPose["part"];
  /** Her keel under midships. */
  x: number;
  y: number;
  /** + bow down, as the sim has it (bow to the right). */
  pitch: number;
  roll: number;
}

/** Her poses as seen from her starboard side: any turn she makes is left
 *  out, and what lies along her stays along her. `k`: cm per metre. */
export function flatten(
  bodies: readonly BodyPose[],
  k: number,
  out: FlatPose[]
): FlatPose[] {
  let cx = 0;
  let cy = 0;
  for (const b of bodies) {
    cx += b.x / bodies.length;
    cy += b.y / bodies.length;
  }
  out.length = Math.min(out.length, bodies.length);
  bodies.forEach((b, i) => {
    const along = (b.x - cx) * Math.cos(b.yaw) + (b.y - cy) * Math.sin(b.yaw);
    out[i] = {
      part: b.part,
      x: (cx + along) * k,
      y: b.z * k,
      pitch: b.pitch,
      roll: b.roll,
    };
  });
  return out;
}

/** Her roll as one of `n` drawn turns, 0 upright. */
export function rollFrame(roll: number, n: number): number {
  const i = Math.round((roll / (2 * Math.PI)) * n) % n;
  return i < 0 ? i + n : i;
}

/** Where (x, y) is in a part's own frame: along her, and over her keel as
 *  she is drawn (cm). */
export function toPart(
  p: Pick<FlatPose, "x" | "y" | "pitch">,
  x: number,
  y: number
): [along: number, up: number] {
  const dx = x - p.x;
  const dy = y - p.y;
  const c = Math.cos(p.pitch);
  const s = Math.sin(p.pitch);
  return [dx * c - dy * s, dx * s + dy * c];
}

/** Ripples: columns this far apart (cm), stepped this often. */
const STEP_CM = 0.5;
const STEP_S = 1 / 240;
/** The most it heaps up (cm). */
const TOP_CM = 13;

export class Ripples {
  private readonly n = Math.round((TUB.halfL * 2) / STEP_CM) + 1;
  private h = new Float32Array(this.n);
  private v = new Float32Array(this.n);
  private left = 0;
  time = 0;
  /** 1/s and cm/s (`Goo`). */
  damp = 0.9;
  speed = 46;
  /** The little waves always there (0..1). */
  calm = 1;

  private index(x: number): number {
    return Math.max(
      0,
      Math.min(this.n - 1, Math.round((x + TUB.halfL) / STEP_CM))
    );
  }

  /** Pushes the top at `x` (+ up, cm/s), `wide` cm across. */
  push(x: number, v: number, wide: number): void {
    const lo = this.index(x - wide * 2);
    const hi = this.index(x + wide * 2);
    for (let i = lo; i <= hi; i += 1) {
      const d = (i * STEP_CM - TUB.halfL - x) / wide;
      this.v[i] += v * Math.exp(-d * d);
    }
  }

  step(dt: number): void {
    this.time += dt;
    this.left = Math.min(0.1, this.left + dt);
    const pull = (this.speed / STEP_CM) ** 2;
    const { h, v, n } = this;
    while (this.left >= STEP_S) {
      this.left -= STEP_S;
      const keep = Math.exp(-this.damp * STEP_S);
      for (let i = 0; i < n; i += 1) {
        // The tub's ends: a wall the wave bounces off.
        const l = h[i > 0 ? i - 1 : 0];
        const r = h[i < n - 1 ? i + 1 : n - 1];
        v[i] = (v[i] + (pull * (l + r - 2 * h[i]) - 12 * h[i]) * STEP_S) * keep;
      }
      let sum = 0;
      for (let i = 0; i < n; i += 1) {
        h[i] = Math.max(-TOP_CM, Math.min(TOP_CM, h[i] + v[i] * STEP_S));
        sum += h[i];
      }
      // As much in the tub as before: what heaps up here is missing there.
      for (let i = 0; i < n; i += 1) h[i] -= sum / n;
    }
  }

  /** The top's height over its level at `x` (cm). */
  heightAt(x: number): number {
    const at = Math.max(0, Math.min(this.n - 1.001, (x + TUB.halfL) / STEP_CM));
    const i = Math.floor(at);
    const u = at - i;
    const t = this.time;
    const idle =
      0.24 * Math.sin(x * 0.27 + t * 1.5) + 0.16 * Math.sin(x * 0.61 - t * 2.1);
    return this.h[i] * (1 - u) + this.h[i + 1] * u + idle * this.calm;
  }

  /** How steep the top is at `x`, over a hull's length. */
  slopeAt(x: number, over = 12): number {
    return (this.heightAt(x + over) - this.heightAt(x - over)) / (over * 2);
  }
}

/**
 * Something that floats and can be picked up: let go in the air it falls,
 * let go under the top it pops up again.
 */
export interface Floaty {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Leans (rad), springing back. */
  tilt: number;
  tiltV: number;
  isHeld: boolean;
}

export const floaty = (x: number, y: number): Floaty => ({
  x,
  y,
  vx: 0,
  vy: 0,
  tilt: 0,
  tiltV: 0,
  isHeld: false,
});

const GRAVITY = 190;

/** One step toward floating at (`homeX`, `top`). Returns the speed (cm/s)
 *  it went in or out of the top with, + going in, or 0. */
export function stepFloaty(
  f: Floaty,
  homeX: number,
  top: number,
  dt: number,
  homing = 1.6
): number {
  const was = f.y - top;
  if (!f.isHeld) {
    if (was > 0.3) f.vy -= GRAVITY * dt;
    else {
      f.vy += (-70 * was - 3.4 * f.vy) * dt;
      f.vx += ((homeX - f.x) * homing - f.vx * 1.8) * dt;
    }
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    const wall = TUB.halfL - 7;
    if (Math.abs(f.x) > wall) {
      f.x = Math.sign(f.x) * wall;
      f.vx *= -0.5;
    }
  }
  f.tiltV += (-46 * f.tilt - 3.2 * f.tiltV) * dt;
  f.tilt += f.tiltV * dt;
  const now = f.y - top;
  if (was > 0.3 && now <= 0.3) return Math.max(0, -f.vy);
  if (was < -0.3 && now >= -0.3 && f.vy > 0) return -f.vy;
  return 0;
}
