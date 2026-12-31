import type { LandRun, LandWorld } from "../types";
import type { Quat } from "../spin";
import { STEP } from "../../drive";
import { clamp, ease, turnTo } from "../../math";

/** Goats: on everything, chewing. The picture is in engine/lands/goat. */
export interface Goat {
  x: number;
  /** Its feet. */
  y: number;
  z: number;
  yaw: number;
  size: number;
  /** White, brown, or black with a white nose. */
  coat: 0 | 1 | 2;
  /** Sitting like a person, or on one leg. */
  pose?: "sit" | "leg";
  /** Head down, 0 to 1. */
  cross?: number;
  /** How far round its legs are, running; left out: standing. */
  run?: number;
  /** Nose up or down (radians), and over to the side. */
  pitch?: number;
  roll?: number;
  /** Turned any way at all, instead. */
  q?: Quat;
  /** Squashed. */
  up?: number;
  isHidden?: boolean;
  /** Its head stays put; else it follows her round, slowly. */
  isStiff?: boolean;
  /** She is this one: with a rider. */
  isHer?: boolean;
  vx?: number;
  vy?: number;
  vz?: number;
}

/** Where its neck is on its body, for one of size 1. */
export const NECK = { x: 2.1, y: 4.5 } as const;

export interface Yeti {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** His stride, and how far he is into: a roar, a breather, holding it out. */
  run: number;
  roar: number;
  puffed: number;
  give: number;
}

/** A ring of sound on its way: about its middle. */
export interface Ring {
  x: number;
  y: number;
  z: number;
  size: number;
  isOn: boolean;
}

export interface GoatWorld extends LandWorld {
  goats: Goat[];
  yeti?: Yeti;
  rings?: Ring[];
}
export const withGoats = (
  w: LandWorld,
  goats: Goat[],
  more: Partial<GoatWorld> = {}
): GoatWorld => Object.assign(w, { goats }, more);

export const goat = (
  x: number,
  y: number,
  z: number,
  yaw: number,
  size = 1,
  coat: Goat["coat"] = 0,
  more: Partial<Goat> = {}
): Goat => ({ x, y, z, yaw, size, coat, ...more });

/** Turns towards an angle, no quicker than `most` a second. */
export const turnBy = (yaw: number, to: number, most: number) =>
  yaw + clamp(turnTo(yaw, to) * ease(9, STEP), -most * STEP, most * STEP);

/** Up and over she goes, to an exact spot, in so many seconds. */
export function throwHer(
  r: LandRun,
  to: { x: number; y: number; z: number },
  high: number,
  seconds: number,
  turns = 0
): void {
  const { n } = r.q;
  const { d } = r;
  Object.assign(n, { flyT: STEP, flyS: seconds, flyHigh: high, turns });
  Object.assign(n, { ax: d.x, ay: d.y, az: d.z, bx: to.x, by: to.y, bz: to.z });
}
/** Once a step: true while she is being thrown. */
export function flyHer(r: LandRun): boolean {
  const { n } = r.q;
  const { d } = r;
  if (!n.flyT) return false;
  n.flyT += STEP;
  const u = Math.min(1, n.flyT / n.flyS);
  const [x, y, z] = [d.x, d.y, d.z];
  d.x = n.ax + (n.bx - n.ax) * u;
  d.z = n.az + (n.bz - n.az) * u;
  d.y = n.ay + (n.by - n.ay) * u + n.flyHigh * 4 * u * (1 - u);
  d.vx = (d.x - x) / STEP;
  d.vy = clamp((d.y - y) / STEP, -60, 90);
  d.vz = (d.z - z) / STEP;
  d.isAir = true;
  d.air = 0.05;
  d.trick = "flip";
  d.turn = n.turns * Math.PI * 2 * u;
  d.turnV = 0;
  if (u < 1) return true;
  n.flyT = 0;
  d.turn = 0;
  d.y += 0.3;
  d.vy = -20;
  const k = Math.min(1, 26 / Math.max(1, Math.hypot(d.vx, d.vz)));
  d.vx *= k;
  d.vz *= k;
  return false;
}
