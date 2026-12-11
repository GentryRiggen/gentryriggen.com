import type { ShipSpec } from "./types";

/**
 * A story's time-lapse (`ShipSpec.clockLapse`, the Carnival Triumph's five
 * days): display only. The sim runs every story in shown seconds; these
 * map its `realT` to the story's clock (seconds after the first event) and
 * back. Pure, so the ship's data, the words and the scene share them.
 */

type Lapse = ShipSpec["clockLapse"];

/** The piece of `lapse` that holds `v` in column `col` (0: realT, 1: clock). */
function piece(
  lapse: NonNullable<Lapse>,
  v: number,
  col: 0 | 1
): [number, number, number, number] {
  let k = 0;
  while (k < lapse.length - 2 && v >= lapse[k + 1][col]) k += 1;
  const [a0, a1] = lapse[k];
  const [b0, b1] = lapse[Math.min(k + 1, lapse.length - 1)];
  return [a0, a1, b0, b1];
}

/**
 * The story clock (seconds after the first event) at the sim's `realT`:
 * linear between the lapse's pairs, on at the nearest piece's rate past
 * either end. Missing or fewer than two pairs: `realT` itself.
 */
export function storyClockS(
  spec: Partial<Pick<ShipSpec, "clockLapse">>,
  realT: number
): number {
  const lapse = spec.clockLapse;
  if (!lapse || lapse.length < 2) return realT;
  const [r0, c0, r1, c1] = piece(lapse, realT, 0);
  return r1 > r0 ? c0 + ((realT - r0) * (c1 - c0)) / (r1 - r0) : c0;
}

/**
 * The sim's `realT` when the story clock reads `clockS` (the inverse of
 * `storyClockS`): the shown second a moment of her story plays at.
 */
export function shownAtClock(
  spec: Partial<Pick<ShipSpec, "clockLapse">>,
  clockS: number
): number {
  const lapse = spec.clockLapse;
  if (!lapse || lapse.length < 2) return clockS;
  const [r0, c0, r1, c1] = piece(lapse, clockS, 1);
  return c1 > c0 ? r0 + ((clockS - c0) * (r1 - r0)) / (c1 - c0) : r0;
}

/** Seconds in a day. */
export const DAY_S = 86400;

/**
 * Which day of her story (1 = the first event's) the clock is on at the
 * sim's `realT`, counted from midnight (a lapse story only; else 1).
 */
export function storyDay(
  spec: Partial<Pick<ShipSpec, "clockLapse">> & Pick<ShipSpec, "clockStartS">,
  realT: number
): number {
  const s = spec.clockStartS + storyClockS(spec, Math.max(0, realT));
  return Math.floor(s / DAY_S) + 1;
}
