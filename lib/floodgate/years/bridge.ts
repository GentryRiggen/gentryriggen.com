/**
 * The bridge is the player's to put: anywhere, as often as they like. It turns
 * itself across whatever ditch or river is there, and steps over to the middle
 * of it, so that near enough is right.
 */
import { heightAt, sample } from "../sim";
import { KINDS } from "../things";
import type { Field, ThingPut } from "../types";

export const BRIDGE_SIZE = 1.15;
const HALF_LONG = KINDS.bridge.r * BRIDGE_SIZE;
/** It looks this far round for the middle of a ditch. */
const REACH = 7;
const STEP = 0.5;
/** Further off it has to be that much better. */
const NEARER = 0.07;
const WAYS = 12;
const ALONG = 4;
/** Less of a dip than this under it is no ditch. */
const A_DITCH = 0.35;

export interface Put {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
}

/** How high a bank is for a bridge: as it came, if it was dug or washed away
 * since. Its legs go down to the ground there is. */
export const bankAt = (field: Field, x: number, z: number): number =>
  Math.max(heightAt(field, x, z), sample(field.first, x, z));

/** How well it would lie there: the dip under it, less how much it leans. */
function dipAt(field: Field, { x, z, yaw }: Put): number {
  const ex = Math.cos(yaw) * HALF_LONG;
  const ez = -Math.sin(yaw) * HALF_LONG;
  const a = bankAt(field, x + ex, z + ez);
  const b = bankAt(field, x - ex, z - ez);
  // Up and down the ditch it is as deep: a pond's hollow is no ditch.
  const on = (way: number) =>
    heightAt(
      field,
      x + Math.sin(yaw) * ALONG * way,
      z + Math.cos(yaw) * ALONG * way
    );
  const mid = Math.max(heightAt(field, x, z), (on(1) + on(-1)) / 2);
  return Math.min(a, b) - mid - 0.6 * Math.abs(a - b);
}

/** Near `x`, `z`, across the ditch; or there as it was, if there is none. */
export function spanNear(field: Field, x: number, z: number, yaw: number): Put {
  let best: Put = { x, z, yaw };
  let most = A_DITCH;
  for (let dx = -REACH; dx <= REACH; dx += STEP)
    for (let dz = -REACH; dz <= REACH; dz += STEP) {
      const off = Math.hypot(dx, dz);
      if (off > REACH) continue;
      for (let k = 0; k < WAYS; k++) {
        const put = { x: x + dx, z: z + dz, yaw: (k / WAYS) * Math.PI };
        const dip = dipAt(field, put) - NEARER * off;
        if (dip <= most) continue;
        most = dip;
        best = put;
      }
    }
  return best;
}

export const bridgePut = ({ x, z, yaw }: Put): ThingPut => ({
  kind: "bridge",
  x,
  z,
  yaw,
  size: BRIDGE_SIZE,
  isSpan: true,
});
