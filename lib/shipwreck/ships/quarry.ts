import type { Opening, ShipSpec } from "./types";

/**
 * Any ship in the $1 Yacht's story (a `"leaky"` one): two stated rules
 * (ours), so a guest far bigger than the yacht has the yacht's morning.
 *
 * - The lake fits her (the spec's R9): the whole quarry is as many times
 *   bigger as she is longer than the yacht (`lakeScaleFor`: its cliffs
 *   and buoys for the scene, its depth for the sim, `lakeDepthFor`). So a
 *   guest stands on her stern with her bow in the air just as the yacht
 *   did. It is never smaller than the real one.
 * - She is as worn out as the yacht was: a tired hull leaks by the square
 *   metre, so the yacht's leaks grow with the skin she has under water
 *   (`leakScaleFor`), at the same shares of her length. A liner with the
 *   yacht's own leaks (a sixth of a square metre) would not notice them.
 */

/** Her skin under water (m², a box's: her bottom and two sides). */
function wettedSkinM2(
  spec: Pick<ShipSpec, "lbp" | "beam" | "draught">
): number {
  return spec.lbp * (spec.beam + 2 * spec.draught);
}

/** How many times bigger the quarry is for `host` (1: as it is). */
export function lakeScaleFor(
  host: Pick<ShipSpec, "loa">,
  story: Pick<ShipSpec, "loa">
): number {
  return Math.max(1, host.loa / story.loa);
}

/** How deep the lake is for `host` in `story`'s quarry (m). */
export function lakeDepthFor(
  host: Pick<ShipSpec, "loa">,
  story: Pick<ShipSpec, "loa" | "seaDepthM">
): number {
  return Math.round(story.seaDepthM * lakeScaleFor(host, story) * 10) / 10;
}

/** How many times bigger the story ship's leaks are in `host`. */
export function leakScaleFor(host: ShipSpec, story: ShipSpec): number {
  return wettedSkinM2(host) / wettedSkinM2(story);
}

/** An opening (or a What if's gash) with its area `scale` times as big. */
export function scaledLeak<O extends Pick<Opening, "areaM2">>(
  o: O,
  scale: number
): O {
  return { ...o, areaM2: o.areaM2 * scale };
}
