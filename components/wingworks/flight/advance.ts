import { STEP } from "@/lib/wingworks/sim/flight";

/**
 * The longest frame the flight ever catches up on, seconds. A tab coming
 * back after minutes away (an iPad app switch) runs one short frame, never
 * a huge catch-up.
 */
export const MAX_FRAME = 0.1;

/**
 * The fixed-step loop's arithmetic: add this frame's time (clamped) to
 * what was left over and say how many whole steps of STEP to run now. The
 * rest is carried to the next frame (and is how far between the last two
 * steps to draw the plane).
 */
export function advance(
  acc: number,
  dt: number
): { steps: number; acc: number } {
  const frame = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), MAX_FRAME) : 0;
  let left = (Number.isFinite(acc) ? Math.max(acc, 0) : 0) + frame;
  let steps = 0;
  // A hair under STEP still counts, so 0.1 s is six steps and not five.
  while (left >= STEP - 1e-9) {
    left -= STEP;
    steps++;
  }
  return { steps, acc: Math.max(left, 0) };
}
