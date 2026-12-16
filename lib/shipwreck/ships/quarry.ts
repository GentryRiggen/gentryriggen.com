import { PERMEABILITY } from "../sim/constants";
import type { Compartment, Opening, ShipSpec } from "./types";

/**
 * Any ship in the $1 Yacht's story (a `"leaky"` one): stated rules (ours),
 * so a guest far bigger than the yacht has the yacht's morning, and every
 * one of them sinks in the lake (`winterhavenCrossovers.test.ts`).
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
 * - She leaks everywhere (`leaksEverywhere`): a smaller leak in every other
 *   room, and old doors and windows up her sides. A liner's bulkheads would
 *   keep her up on the yacht's leaks alone.
 * - She is stripped bare (`strippedRooms`) and holds no trapped air
 *   (`crossover`), so nothing in her floats her once she is full.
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

/** The leak in each of a guest's other rooms, for its share of her length:
 *  this much of what the yacht's own leaks come to in her. */
export const REST_LEAK_SHARE = 0.5;
/** The same for her upper decks' old doors and windows, each side. */
export const UPPER_LEAK_SHARE = 0.5;
/** How much of her upperworks' side is old windows that let the lake in. */
export const OPEN_WINDOW_SHARE = 0.02;
/** An old door or window's height over its deck (m): its sill, its top. */
const UPPER_LEAK_Z = { low: 0.3, high: 1.5 } as const;

/**
 * A guest's leaks (`moved`: the yacht's, moved onto her and grown to
 * `areaM2` in all): a worn-out ship leaks everywhere. Every room low in her
 * that they miss has a smaller one, and so, on both sides, has every
 * upper deck: over a deck that shuts a room off from the water under it
 * (`tweenDeck`), and in her upperworks (`superstructure`, named). Those
 * wait for the lake to come up to them. So no bulkhead keeps her up.
 */
export function leaksEverywhere(
  host: Pick<ShipSpec, "lbp" | "compartments" | "superstructure" | "sheerZ">,
  moved: readonly Opening[],
  gash: Pick<Opening, "areaM2" | "zLow" | "zHigh">
): Opening[] {
  const out = [...moved];
  const wet = new Set(moved.map((o) => o.compartmentId));
  const areaOf = (r: { fromX: number; toX: number }, share: number) =>
    (gash.areaM2 * share * (r.toX - r.fromX)) / host.lbp;
  host.compartments.forEach((c, k) => {
    const x = (c.fromX + c.toX) / 2;
    if (!wet.has(c.id))
      out.push({
        compartmentId: c.id,
        areaM2: areaOf(c, REST_LEAK_SHARE),
        zLow: gash.zLow,
        zHigh: gash.zHigh,
        x,
        // A wing room on its own side, the others turn about.
        side:
          c.span && c.span.side !== "centre"
            ? c.span.side
            : k % 2 === 0
              ? "starboard"
              : "port",
      });
    if (c.tweenDeck)
      for (const side of ["port", "starboard"] as const)
        out.push({
          compartmentId: c.id,
          areaM2: areaOf(c, UPPER_LEAK_SHARE),
          zLow: c.tweenDeck.z + UPPER_LEAK_Z.low,
          zHigh: c.tweenDeck.z + UPPER_LEAK_Z.high,
          x,
          side,
        });
  });
  for (const b of host.superstructure) {
    if (!b.id) continue;
    const x = (b.fromX + b.toX) / 2;
    const floor = b.baseZ ?? host.sheerZ(x);
    for (const side of ["port", "starboard"] as const)
      out.push({
        compartmentId: b.id,
        areaM2: OPEN_WINDOW_SHARE * (b.toX - b.fromX) * (b.topZ - floor),
        zLow: floor + UPPER_LEAK_Z.low,
        zHigh: b.topZ,
        x,
        side,
      });
  }
  return out;
}

/** How much of a stripped room is room for water (nearly all of it). */
export const STRIPPED_PERMEABILITY = 0.97;

/**
 * A guest's rooms in the quarry: stripped bare, as a ship sold for a dollar
 * is. So a ship full to the brim has nothing left in her to hover on (the
 * light Normandie and Queen Elizabeth would, as they are).
 */
export function strippedRooms(compartments: readonly Compartment[]) {
  return compartments.map((c) => ({
    ...c,
    permeability: Math.max(
      c.permeability ?? PERMEABILITY[c.kind],
      STRIPPED_PERMEABILITY
    ),
  }));
}
