/** What comes down the river each year, and how. */
import type { FloodKind } from "../types";

export const YEARS = 6;

/** Each year's flood, in the first one's. */
const GROWS: readonly number[] = [1, 1.2, 1.42, 1.68, 1.96, 2.3];

/** Seconds the gate stays open, and then until the last of it has gone by. */
const LASTS: Record<FloodKind, number> = { wave: 10, long: 15, two: 14 };
const GOES_BY = 7;
export const lastsFor = (kind: FloodKind): number => LASTS[kind] + GOES_BY;

/** Year one is a plain wave; the rest in turn, a different turn each valley. */
const TURNS: readonly (readonly FloodKind[])[] = [
  ["wave", "long", "two", "wave", "long", "two"],
  ["wave", "two", "long", "two", "wave", "long"],
  ["wave", "long", "wave", "two", "long", "wave"],
];
export const kindFor = (seed: number, year: number): FloodKind =>
  TURNS[seed % TURNS.length][(year - 1) % YEARS];

const ramp = (from: number, to: number, t: number): number =>
  Math.min(1, Math.max(0, (t - from) / (to - from)));

/** 0 to 1: how much of its height a flood has, `t` seconds after the lever. */
function heightOf(kind: FloodKind, t: number): number {
  if (t > LASTS[kind]) return 0;
  const ends = 1 - ramp(LASTS[kind] - 2, LASTS[kind], t);
  const starts = ramp(0, 0.5, t);
  switch (kind) {
    case "wave":
      return starts * ends * (1 - 0.55 * ramp(3.5, 6, t));
    case "long":
      return starts * ends * 0.68;
    case "two": {
      const gap = ramp(3.2, 4.6, t) - ramp(7, 7.6, t);
      return starts * ends * (0.92 - 0.72 * gap);
    }
  }
}

/** How hard the river should run now, in gates. `size`: of the first year. */
export const flowAt = (
  kind: FloodKind,
  size: number,
  year: number,
  t: number
): number => size * GROWS[Math.min(year, YEARS) - 1] * heightOf(kind, t);
