import type { GunSide } from "../cannons/cannons";
import type { Aim } from "./aim";
import { ARM_COUNT, BALLS_EACH, isTarget, type Fight } from "./fight";

/**
 * What ships without guns have against the kraken, pure: distress rockets
 * that burst beside its arms, and fire hoses that sweep along them. One tap
 * does as much as a broadside does (`aim.ts`), so every ship's fight is as
 * easy as the next: about three taps.
 */

/** Rockets a tap, how far apart (s: under three flashes a second), and how
 *  long each climbs before it bursts (s). */
export const ROCKETS = 3;
export const ROCKET_EACH_S = 0.62;
export const ROCKET_CLIMB_S = 1.15;
/** Then this long before the next lot (s). */
export const ROCKETS_AGAIN_S = 1.3;
/** One rocket's bang and light: an arm lets go. */
export const ROCKET_WORTH = BALLS_EACH;

/** Jets a tap, how long they play (s), and when each has soaked its arm
 *  enough to count as a ball (s after the tap). */
export const JETS = 3;
export const JET_S = 3;
export const JET_REACH_S = 0.55;
export const JET_STRIKES_S = [0.95, 1.55, 2.15] as const;
export const JETS_AGAIN_S = 0.9;

/**
 * The arm to go for from `x`, `y` (earth): the nearest that is up, the ones
 * on the side looked at first, one that is nearly done before a fresh one,
 * and none that something else is already after. `null`: none is up.
 */
export function armFor(
  f: Fight,
  aims: readonly Aim[],
  looked: GunSide,
  x: number,
  y: number,
  taken: readonly (number | null)[]
): number | null {
  const s = looked === "port" ? 1 : -1;
  let best = Infinity;
  let arm: number | null = null;
  for (let i = 0; i < ARM_COUNT; i += 1) {
    if (!isTarget(f.arms[i], f.clock) || taken.includes(i)) continue;
    const d =
      Math.hypot(aims[i].x - x, aims[i].y - y) +
      (aims[i].side === s ? 0 : 1e4) -
      300 * f.arms[i].balls;
    if (d < best) {
      best = d;
      arm = i;
    }
  }
  return arm;
}

/** How bright a rocket's bang is `s` seconds after it (0–1): one soft swell,
 *  never a flicker. */
export function bangLight(s: number): number {
  if (s < 0 || s > 1.6) return 0;
  return s < 0.08 ? s / 0.08 : Math.exp(-(s - 0.08) * 3.2);
}
