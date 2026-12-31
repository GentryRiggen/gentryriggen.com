import type { Drive } from "../../drive";
import { makePlace } from "../place";
import type { LandRun, LandWorld, Plan } from "../types";

/** What moves in the Big Match besides her: the rules move it, the look
 *  (components/tides-out/engine/lands/match) only reads it. */

/** The goal that would rather be somewhere else, and who is minding it. */
export interface Kick {
  goal: { x: number; z: number; yaw: number; up: number; pace: number };
  /** Where he is, and how he is: 0 minding, 1 dancing, 2 flat out. */
  keeper: { x: number; z: number; yaw: number; mood: 0 | 1 | 2; t: number };
}
export interface Hurdle {
  x: number;
  y: number;
  z: number;
  /** How high its bar is. */
  high: number;
  /** Knocked flat: 0 to 1. On its way over: how fast. */
  flat: number;
  /** 0 it stands, 1 it runs, 2 it has tripped. */
  mode: 0 | 1 | 2;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  turn: number;
}
export interface Hurdles {
  list: Hurdle[];
  /** Seconds since they all set off, or -1. */
  runT: number;
}
export interface Pin {
  x: number;
  y: number;
  z: number;
  x0: number;
  z0: number;
  vx: number;
  vy: number;
  vz: number;
  /** Which way over it is, how far, and how fast. */
  way: number;
  tip: number;
  spin: number;
  isHit: boolean;
}
export interface Bowl {
  pins: Pin[];
  /** Which go it is, and how far back up the pipe she is, or -1. */
  go: 1 | 2 | 3;
  backT: number;
  /** 0 to 1: how funny they think it is. */
  giggle: number;
}
export interface Golf {
  /** Which way round the sails are. */
  sails: number;
  hole: { x: number; z: number; yaw: number; pace: number };
  /** How far out of the ground the mole is: 0 to 1. */
  mole: number;
  /** The heaps it has left behind. */
  heaps: { x: number; z: number; t: number }[];
}
export interface Dive {
  /** 0 up the tower, 1 along the board, 2 in the air, 3 in the pool. */
  mode: 0 | 1 | 2 | 3;
  /** How far round the tower she is (radians), all the way up. */
  round: number;
  t: number;
  /** How far down the end of the board is bent. */
  bend: number;
  pool: { x: number; z: number; lift: number; pace: number; yaw: number };
}
export interface Sumo {
  duck: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    /** Times as big as he is when he lets it all out. */
    size: number;
    /** Just quacked, or been bumped: seconds left of it. */
    quack: number;
    wobble: number;
    /** Seconds since he went off the edge, or -1. */
    off: number;
    pitch: number;
  };
  puff: number;
}
export interface Park {
  ball: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    q: [number, number, number, number];
    /** Seconds till it is back on the spot, or 0. */
    netT: number;
  };
  goals: number;
  /** How far along the last bit of the track the snail is: 0 to 1. */
  snail: number;
  snailPace: number;
  isHome: boolean;
}

export interface MatchWorld extends LandWorld {
  /** How wild the stands are, 0 to 1: it wears off. */
  cheer: number;
  kick?: Kick;
  hurdles?: Hurdles;
  bowl?: Bowl;
  golf?: Golf;
  dive?: Dive;
  sumo?: Sumo;
  park?: Park;
}

type Bits = Partial<Omit<MatchWorld, keyof LandWorld>>;
export const place = (plan: Plan, bits: Bits, own: Partial<LandWorld> = {}) =>
  ({ ...makePlace(plan), ...own, cheer: 0.25, ...bits }) as MatchWorld;

/** The world as it is here, calming down a little. */
export function here(r: LandRun): MatchWorld {
  const w = r.world as MatchWorld;
  w.cheer += ((r.q.wonT >= 0 ? 1 : 0.22) - w.cheer) * 0.012;
  if (r.isHonk) w.cheer = Math.max(w.cheer, 0.75);
  return w;
}
/** Thrown: off she goes, that way and up. */
export function fling(d: Drive, vx: number, vz: number, vy: number): void {
  Object.assign(d, { vx, vz, vy, isAir: true, air: 0 });
  d.y += 0.3;
}
export const pick = <T>(list: readonly T[], k: number): T =>
  list[Math.floor(k * list.length) % list.length];
