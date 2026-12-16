/** A ship's wake at her stern: this far each side (m). */
export const WAKE_HALF_M = 8;
/** A hull narrower than this (m) is a boat's, and never hides 16 m of foam. */
const BOAT_BEAM_M = 6;

/**
 * Half the width of her wake at the stern (m). Every ship has the same one
 * at sea; a boat's (the $1 Yacht's) is as narrow as she is, and so is any
 * small ship's on the lake, where there is no swell to lose it in.
 */
export function wakeHalfMFor(beam: number, onLake: boolean): number {
  return onLake || beam < BOAT_BEAM_M
    ? Math.min(WAKE_HALF_M, beam * 0.45)
    : WAKE_HALF_M;
}
