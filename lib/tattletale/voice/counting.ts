import { ALOUD } from "../round";
import type { GranCue } from "./script";

/**
 * When Gran speaks while she counts. The number over her head, the clock and
 * the band do the counting; she says something warm as she starts, a word to
 * herself now and then, and the last five out loud. Every number all the way
 * down was the worst of her, and a number here and there sounds like skipping.
 */
export type Call = Extract<GranCue, "hello" | "aside"> | number;

/** Seconds between two of her remarks: at least, and at most. */
export const GAP = 8;
const LONG = 12;
/** Quiet before the last five: no remark with fewer than this to go. */
const HUSH = ALOUD + 4;
/** Too few to begin with for a whole sentence first. */
const SHORT = ALOUD + 4;

export class Counting {
  private at = -1;
  private next = 0;

  constructor(private readonly random: () => number = Math.random) {}

  open(): void {
    this.at = -1;
  }

  /**
   * Each picture, with the number over her head and the seconds so far. What
   * she says now, or nothing, which is usual.
   */
  hear(n: number, time: number, isHurried = false): Call | null {
    if (n === this.at || n < 1) return null;
    const isFirst = this.at < 0;
    this.at = n;
    if (n <= ALOUD) return n;
    if (!isFirst && (isHurried || time < this.next || n < HUSH)) return null;
    this.next = time + GAP + this.random() * (LONG - GAP);
    if (!isFirst) return "aside";
    return n < SHORT ? null : "hello";
  }
}
