/** The tools the valleys are modelled with. */
import { HALF, SIZE } from "@/lib/floodgate/grid";
import type { ThingId, ThingPut } from "@/lib/floodgate/types";
import { dice } from "./noise";

export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** 0 before `from`, 1 after `to`, soft at both ends. */
export function ease(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** The higher (`k` above 0) of two grounds, with the crease rounded off. */
export function blendMax(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}
export const blendMin = (a: number, b: number, k: number): number =>
  -blendMax(-a, -b, k);

/** 0 at the back (north) of the block, 1 at the front. */
export const down = (z: number): number => (z + HALF) / SIZE;

/** A smooth hill, 0 to 1, `rx` by `rz` wide to its foot, turned by `yaw`. */
export function mound(
  x: number,
  z: number,
  cx: number,
  cz: number,
  rx: number,
  rz = rx,
  yaw = 0
): number {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const dx = (c * (x - cx) + s * (z - cz)) / rx;
  const dz = (c * (z - cz) - s * (x - cx)) / rz;
  const d = dx * dx + dz * dz;
  return d >= 1 ? 0 : (1 - d) * (1 - d) * (1 + 0.6 * d);
}

/** Steps with flat tops and steep risers, as in layered rock. */
export function steps(y: number, high: number, steep: number): number {
  const n = Math.floor(y / high);
  const f = y / high - n;
  return (n + ease(steep, 1, f)) * high + f * high * 0.08;
}

/** x, z, height of its floor, half its floor's width, how wide its bank is. */
export type Stop = readonly [
  x: number,
  z: number,
  y: number,
  wide: number,
  bank: number,
];

/** Where a place is beside a path: see `path`. */
export interface Beside {
  /** How far off its middle. */
  d: number;
  y: number;
  wide: number;
  bank: number;
}

const BENDS = 7;

/**
 * A winding path through the stops, curved in plan. Its height goes evenly from
 * stop to stop, so two stops close together make a waterfall.
 */
export function path(stops: readonly Stop[]): (x: number, z: number) => Beside {
  const line: number[][] = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[Math.max(0, i - 1)];
    const b = stops[i];
    const c = stops[i + 1];
    const d = stops[Math.min(stops.length - 1, i + 2)];
    for (let k = 0; k < BENDS; k++) {
      const t = k / BENDS;
      const curve = (n: 0 | 1): number =>
        0.5 *
        (2 * b[n] +
          (c[n] - a[n]) * t +
          (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
          (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
      line.push([
        curve(0),
        curve(1),
        mix(b[2], c[2], t),
        mix(b[3], c[3], t),
        mix(b[4], c[4], t),
      ]);
    }
  }
  line.push([...stops[stops.length - 1]]);

  return (x, z) => {
    let best = Infinity;
    let sum = 0;
    let y = 0;
    let wide = 0;
    let bank = 0;
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i];
      const b = line[i + 1];
      const ex = b[0] - a[0];
      const ez = b[1] - a[1];
      const t = Math.min(
        1,
        Math.max(
          0,
          ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1)
        )
      );
      const dx = x - a[0] - ex * t;
      const dz = z - a[1] - ez * t;
      const d = dx * dx + dz * dz;
      if (d < best) best = d;
      // Every piece has a say, near ones by far the most: just taking the
      // nearest leaves a step in the ground on the inside of each bend.
      const near = 1 / (d + 0.4);
      const say = near * near * near * near;
      sum += say;
      y += say * mix(a[2], b[2], t);
      wide += say * mix(a[3], b[3], t);
      bank += say * mix(a[4], b[4], t);
    }
    return {
      d: Math.sqrt(best),
      y: y / sum,
      wide: wide / sum,
      bank: bank / sum,
    };
  };
}

/** Cuts a path into the ground: a flat dished floor, then its bank. */
export function carve(ground: number, p: Beside): number {
  const floor = p.y + 0.35 * Math.min(1, (p.d / p.wide) ** 2);
  return mix(floor, ground, ease(p.wide, p.wide + p.bank, p.d));
}

/** Land beside a path stands at least `lip` over its floor, for `reach` units. */
export function banked(
  ground: number,
  p: Beside,
  lip: number,
  reach: number
): number {
  const edge = p.wide + p.bank;
  const high = mix(ground, p.y + lip, 1 - ease(edge, edge + reach, p.d));
  return blendMax(ground, high, 0.8);
}

/** 1 in the middle of a round place, 0 outside it, soft for `rim` units. */
export const inside = (
  x: number,
  z: number,
  cx: number,
  cz: number,
  r: number,
  rim: number
): number => 1 - ease(r, r + rim, Math.hypot(x - cx, z - cz));

/** A group of trees or stones thrown round a middle, kept off some places. */
export function grove(
  kinds: readonly ThingId[],
  x: number,
  z: number,
  spread: number,
  count: number,
  seed: number,
  apart = 3
): ThingPut[] {
  const roll = dice(seed);
  const put: ThingPut[] = [];
  for (let tries = 0; put.length < count && tries < count * 12; tries++) {
    const a = roll() * Math.PI * 2;
    const d = Math.sqrt(roll()) * spread;
    const it = {
      kind: kinds[Math.floor(roll() * kinds.length)],
      x: x + Math.cos(a) * d,
      z: z + Math.sin(a) * d,
      yaw: roll() * Math.PI * 2,
      size: 0.8 + roll() * 0.45,
    };
    if (put.every((o) => Math.hypot(o.x - it.x, o.z - it.z) >= apart))
      put.push(it);
  }
  return put;
}

/** A row from one place to another, each piece turned along the row. */
export function row(
  kind: ThingId,
  from: readonly [number, number],
  to: readonly [number, number],
  count: number,
  size = 1
): ThingPut[] {
  const yaw = Math.atan2(-(to[1] - from[1]), to[0] - from[0]);
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0 : i / (count - 1);
    return {
      kind,
      x: mix(from[0], to[0], t),
      z: mix(from[1], to[1], t),
      yaw,
      size,
    };
  });
}
