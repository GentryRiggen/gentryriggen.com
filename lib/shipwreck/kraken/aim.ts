import {
  dryGuns,
  hash01,
  ROLL_S,
  type GunNow,
  type GunSide,
  type Shot,
} from "../cannons/cannons";
import { ARM_COUNT, isTarget, type Fight } from "./fight";

/**
 * Her guns at the kraken, pure. The order is an ordinary rolling broadside
 * (`cannons.ts`), but each gun picks its arm only as it fires, for they
 * never hold still. Kind to a small gunner: three balls in four hit.
 */
const HIT_SHARE = 0.76;
/** Balls at this range fly slower, so they are seen to go (m/s). */
const BALL_MS = 34;
const G = 9.81;

export interface Aim {
  x: number;
  y: number;
  z: number;
  side: 1 | -1;
}

/** The arms up on this side of her. */
export function armsOn(
  f: Fight,
  aims: readonly Aim[],
  side: GunSide
): number[] {
  const s = side === "port" ? 1 : -1;
  const out: number[] = [];
  for (let i = 0; i < ARM_COUNT; i += 1)
    if (aims[i].side === s && isTarget(f.arms[i], f.clock)) out.push(i);
  return out;
}

/** The side to fire: the one looked at, or the other if only it has arms. */
export function sideToFire(
  f: Fight,
  aims: readonly Aim[],
  looked: GunSide
): GunSide {
  const other = looked === "port" ? "starboard" : "port";
  return armsOn(f, aims, looked).length === 0 &&
    armsOn(f, aims, other).length > 0
    ? other
    : looked;
}

/** The broadside's guns and moments, no aim yet (`shootAtKraken`). */
export function krakenBroadside(
  guns: readonly GunNow[],
  side: GunSide,
  seed: number
): Shot[] {
  return dryGuns(guns).map((gun, i) => ({
    gun,
    side,
    delay: i * ROLL_S + (hash01(seed, i) - 0.5) * 0.06 + 0.05,
    v: null,
    flight: 0,
    at: [gun.x, gun.y],
    barrel: null,
  }));
}

export interface KrakenShot {
  v: [number, number, number];
  flight: number;
  /** Where it comes to: an arm, or the sea beyond. */
  at: [number, number, number];
  arm: number | null;
}

/** Where gun `g` sends its ball now: at the arm nearest to letting go that
 *  is nearest to it, just past one, or away over the sea. */
export function shootAtKraken(
  g: GunNow,
  f: Fight,
  aims: readonly Aim[],
  side: GunSide,
  luck: number
): KrakenShot {
  let arm: number | null = null;
  let best = Infinity;
  for (const i of armsOn(f, aims, side)) {
    const d =
      Math.hypot(aims[i].x - g.x, aims[i].y - g.y) - 9 * f.arms[i].balls;
    if (d < best) {
      best = d;
      arm = i;
    }
  }
  let at: [number, number, number];
  if (arm === null || luck > HIT_SHARE) {
    const r = 34 + 40 * ((luck * 7.3) % 1);
    const a = ((luck * 13.7) % 1) * 0.3 - 0.15;
    at = [
      g.x + (g.ux * Math.cos(a) - g.uy * Math.sin(a)) * r,
      g.y + (g.ux * Math.sin(a) + g.uy * Math.cos(a)) * r,
      0,
    ];
    arm = null;
  } else at = [aims[arm].x, aims[arm].y, aims[arm].z];
  const d = Math.hypot(at[0] - g.x, at[1] - g.y);
  const flight = Math.max(0.16, d / BALL_MS);
  return {
    v: [
      (at[0] - g.x) / flight,
      (at[1] - g.y) / flight,
      (at[2] - g.z) / flight + (G * flight) / 2,
    ],
    flight,
    at,
    arm,
  };
}
