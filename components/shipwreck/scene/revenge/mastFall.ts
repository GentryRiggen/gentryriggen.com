import { REVENGE_TIMES } from "@/lib/shipwreck/ships/revenge";

/**
 * Her foremast coming down when she strikes (ours: no source says one
 * fell). It cracks, hangs a moment, then topples forward over her port
 * bow with its sails still set, slaps the sea and settles. A rule, not
 * physics, read off shown time, so a scrub shows the right moment.
 */

const CRACK_S = 1.1;
const FALL_S = 3.6;
/** How far round it goes: its head in the sea beside her. */
const DOWN = 1.83;
/** Which way it falls: this far round from her bow to port. */
export const FALL_YAW = 1.02;

/** How far over it is (radians) at shown second t. */
export function mastFallen(t: number): number {
  const s = t - REVENGE_TIMES.mast;
  if (s <= 0) return 0;
  if (s < CRACK_S) return 0.07 * Math.sin((s / CRACK_S) * Math.PI * 0.5);
  const u = (s - CRACK_S) / FALL_S;
  if (u < 1) return 0.07 + (DOWN - 0.07) * u ** 2.3;
  // The slap: a small bounce on the water.
  const b = s - CRACK_S - FALL_S;
  return DOWN - 0.1 * Math.exp(-b * 1.6) * Math.abs(Math.sin(b * 3.2));
}

export const MAST_SPLASH_T = REVENGE_TIMES.mast + CRACK_S + FALL_S;
export const MAST_CRACK_T = REVENGE_TIMES.mast;
