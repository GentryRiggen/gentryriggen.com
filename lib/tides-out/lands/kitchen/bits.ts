import { G, type Drive } from "../../drive";

/** Everything in the kitchen that moves by itself. */

export interface Pea {
  x: number;
  y: number;
  z: number;
  vy: number;
  r: number;
  /** How far it has rolled (radians). */
  roll: number;
  mode: "wait" | "chase" | "over" | "plug";
  t: number;
}
export interface Egg {
  /** On her roof; hopping off it; or open. */
  mode: "roof" | "hop" | "open";
  cracks: number;
  /** Over the roof, how high, and how fast. */
  up: number;
  v: number;
  /** Which way it leans. */
  tilt: number;
  tiltV: number;
  t: number;
  chick: { x: number; y: number; z: number; yaw: number; pace: number };
}
export interface Toaster {
  x: number;
  z: number;
  yaw: number;
  high: number;
  /** 0 the lever is up, 1 down; and how red it is inside. */
  down: number;
  glow: number;
  /** Seconds since it had her, or -1; and since it went ping, or -1. */
  heldT: number;
  pingT: number;
}
export interface Slice {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  turn: number;
  turnV: number;
  yaw: number;
  /** Lying there, butter up. */
  isDown: boolean;
}
export interface Knife {
  x: number;
  /** 0 on the board, 1 up. */
  up: number;
  was: number;
  phase: number;
  beat: number;
}
export interface Cake {
  x: number;
  z: number;
  /** Seconds since the cover came off, or -1. */
  t: number;
  /** The last knife: 0 down, 1 up. */
  knife: number;
}
export interface Milk {
  /** Its top now, and where it began. */
  y: number;
  full: number;
  /** Seconds since the straw went in, or -1. */
  t: number;
  strawY: number;
}
export interface Flake {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  r: number;
}
export interface Kitten {
  x: number;
  z: number;
  r: number;
  high: number;
  /** Seconds since it was woken, or -1. */
  t: number;
}
export interface Cat {
  mode: "asleep" | "eye" | "sniff" | "sneeze" | "done";
  t: number;
  /** 0 shut, 1 wide open. */
  lids: number;
  /** Where the eyes look (radians from straight ahead). */
  look: number;
}
export interface Paw {
  x: number;
  z: number;
  /** Where the arm comes from. */
  yaw: number;
  /** Over the table. */
  y: number;
  t: number;
  wait: number;
}
export interface Giant {
  x: number;
  z: number;
  /** -1 a big breath in, 1 out. */
  breath: number;
  t: number;
}
export interface Spoon {
  x: number;
  z: number;
  yaw: number;
  /** Seconds since it went off, or -1. */
  t: number;
}

export interface Bits {
  pea?: Pea;
  egg?: Egg;
  toasters?: Toaster[];
  slices?: Slice[];
  knives?: Knife[];
  cake?: Cake;
  milk?: Milk;
  flakes?: Flake[];
  /** Which flake the flag stands on. */
  boat?: Flake;
  kittens?: Kitten[];
  cat?: Cat;
  paw?: Paw;
  giant?: Giant;
  spoon?: Spoon;
  /** Jam still on the wheels, 0 to 1. */
  jam?: number;
}

/** Throws her so that she comes down just there. */
export function toss(
  d: Drive,
  to: { x: number; y: number; z: number },
  up: number
): number {
  const t = (up + Math.sqrt(Math.max(1, up * up - 2 * G * (to.y - d.y)))) / G;
  d.vx = (to.x - d.x) / t;
  d.vz = (to.z - d.z) / t;
  d.vy = up;
  d.y += 0.3;
  d.isAir = true;
  d.air = 0;
  d.turn = d.turnV = 0;
  d.ride = null;
  d.dizzy = 0;
  d.push = 0;
  return t;
}
/** Held quite still. */
export function hold(d: Drive, x: number, y: number, z: number): void {
  d.x = x;
  d.y = y;
  d.z = z;
  d.vx = d.vy = d.vz = 0;
  d.isAir = false;
  d.turn = d.turnV = 0;
  d.push = 0;
}
/** Up she goes, and a bit that way. */
export function flick(d: Drive, vx: number, up: number, vz: number): void {
  d.vx = vx;
  d.vz = vz;
  d.vy = up;
  d.y += 0.3;
  d.isAir = true;
  d.air = 0;
  d.push = 0;
}
