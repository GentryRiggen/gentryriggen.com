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

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * The calendar date her clock is on at the sim's `realT`, for a story
 * with a date (`clockDate`, the Endurance's): "Wed 27 Oct". Day 1 is
 * `clockDate`; the weekday is the real calendar's (proleptic Gregorian,
 * from `Date.UTC`, so no time zone moves it). Missing `clockDate`: null.
 */
export function storyDateText(
  spec: Partial<Pick<ShipSpec, "clockLapse" | "clockDate">> &
    Pick<ShipSpec, "clockStartS">,
  realT: number
): string | null {
  const d = spec.clockDate;
  if (!d) return null;
  const date = new Date(
    Date.UTC(d.year, d.month - 1, d.day + storyDay(spec, realT) - 1)
  );
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

/** The day line over the HUD's clock on a time-lapse story: her date
 *  ("Wed 27 Oct") when she has one, else "Day 2". */
export function storyDayText(
  spec: Partial<Pick<ShipSpec, "clockLapse" | "clockDate">> &
    Pick<ShipSpec, "clockStartS">,
  realT: number
): string {
  return storyDateText(spec, realT) ?? `Day ${storyDay(spec, realT)}`;
}
