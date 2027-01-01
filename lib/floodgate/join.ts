/**
 * A finger is broad and hides what is under it, so a swipe seldom ends where it
 * was meant to. A ditch that stops just short of water, or of a place that
 * wants some, goes on to it; a wall that stops just short of the bank goes on
 * into it. Only the way it was heading, and never far.
 */
import { surfaceOf } from "./sim";
import type { Field, Spot } from "./types";

export interface At {
  readonly x: number;
  readonly z: number;
}

/** A fingertip from afar, in world units. Close by it is less: the `size`. */
export const JOINS = 7;
/** To each side of the way it was heading, in radians. */
const ASIDE = [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6, 0.8, -0.8];
const WET = 0.12;
/** Lower than the land once was by this much: somebody dug here. */
const DUG = 0.8;

const isWetOrDug = (
  field: Field,
  before: Float32Array,
  x: number,
  z: number
): boolean =>
  surfaceOf(field.water, x, z, 1) > WET ||
  surfaceOf(field.first, x, z, 1) - surfaceOf(before, x, z, 1) > DUG;

const isIn = (spots: readonly Spot[], x: number, z: number): boolean =>
  spots.some((s) => Math.hypot(x - s.x, z - s.z) < s.r * 0.6);

/** Is there something a ditch may join, any way at all? A quick look. */
export function isNearWater(
  field: Field,
  before: Float32Array,
  { x, z }: At,
  reach: number
): boolean {
  for (let u = 1; u <= reach; u += 1.5)
    for (let a = 0; a < 12; a++) {
      const way = (a / 6) * Math.PI;
      if (
        isWetOrDug(field, before, x + Math.cos(way) * u, z + Math.sin(way) * u)
      )
        return true;
    }
  return false;
}

/**
 * Where a ditch that ends at `at`, heading `way`, goes on to. Null: there is
 * nothing, or it is there already.
 */
export function waterAhead(
  field: Field,
  before: Float32Array,
  thirsty: readonly Spot[],
  at: At,
  way: number,
  r: number,
  reach: number
): At | null {
  const has = (x: number, z: number) =>
    isWetOrDug(field, before, x, z) || isIn(thirsty, x, z);
  if (has(at.x, at.z)) return null;
  let best: At | null = null;
  let least = Infinity;
  for (const aside of ASIDE) {
    const [dx, dz] = [Math.cos(way + aside), Math.sin(way + aside)];
    for (let u = r * 0.5; u <= reach; u += 0.5) {
      const cost = u * (1 + Math.abs(aside) * 0.6);
      if (cost >= least) break;
      if (!has(at.x + dx * u, at.z + dz * u)) continue;
      least = cost;
      best = { x: at.x + dx * (u + 1), z: at.z + dz * (u + 1) };
      break;
    }
  }
  return best;
}

/** As high as the wall, or so nearly that only a brim would get by. */
const BRIM = 0.4;
/** A bank that is lower than that, and still the top of one. */
const UP = 0.8;
const BELOW = 2.2;

/** Where a wall with its top at `level` meets the bank ahead. Null: none near. */
export function bankAhead(
  before: Float32Array,
  at: At,
  way: number,
  level: number,
  r: number,
  reach: number
): At | null {
  const here = surfaceOf(before, at.x, at.z, 0.8);
  if (here >= level - BRIM) return null;
  let best: At | null = null;
  let least = Infinity;
  for (const aside of ASIDE) {
    if (Math.abs(aside) > 0.7) continue;
    const [dx, dz] = [Math.cos(way + aside), Math.sin(way + aside)];
    const point = (u: number) => ({ x: at.x + dx * u, z: at.z + dz * u });
    let top = -Infinity;
    let topAt = 0;
    for (let u = r * 0.5; u <= reach; u += 0.5) {
      const p = point(u);
      const high = surfaceOf(before, p.x, p.z, 0.8);
      if (high > top + 0.05) [top, topAt] = [high, u];
      if (high >= level - BRIM) break;
    }
    const isBank = top >= here + UP && top >= level - BELOW;
    if (top < level - BRIM && !isBank) continue;
    const cost = topAt * (1 + Math.abs(aside) * 0.6);
    if (cost >= least) continue;
    least = cost;
    best = point(topAt + 0.8);
  }
  return best;
}
