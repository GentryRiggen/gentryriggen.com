import { titanic } from "@/lib/shipwreck/ships";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";

/** The berg's half length and half breadth (m), before its lumps. */
export const BERG_HALF_LENGTH = 42;
export const BERG_HALF_BREADTH = 30;
/** How far its lumps can reach past those. */
const LUMPS = 1.32;

/**
 * Where the iceberg is at shown time `t` about the ship (m; `x` ahead, `z`
 * out to starboard): the Titanic's (105 m forward, 46 m out), as far along
 * and out from any ship in her wreck (a crossover), slipping astern.
 *
 * A boat shorter than the berg is broad on one side (the $1 Yacht) would
 * be inside it there, so it stands clear: its whole breadth out from her
 * side and half its length ahead.
 */
export function icebergPlace(
  ship: Pick<ShipSpec, "lbp" | "beam">,
  t: number
): { x: number; z: number } {
  if (ship.lbp < BERG_HALF_BREADTH)
    return {
      x: BERG_HALF_LENGTH / 2 - t * 0.38,
      z: BERG_HALF_BREADTH * LUMPS + ship.beam / 2 + 4 + t * 0.06,
    };
  return {
    x: 105 * (ship.lbp / titanic.lbp) - t * 0.38,
    z: 46 + (ship.beam - titanic.beam) / 2 + t * 0.06,
  };
}
