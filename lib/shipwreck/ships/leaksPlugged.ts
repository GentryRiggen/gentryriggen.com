import type { ShipSpec } from "./types";
import { WINTERHAVEN_PLUGGED } from "./winterhaven";

/** Each spec with its leaks plugged, cached (the same object every time,
 *  as `specFor` caches crossovers). */
const pluggedSpecs = new WeakMap<ShipSpec, ShipSpec>();

/**
 * The spec with the leaks plugged (the $1 Yacht's What if "Plug the
 * leaks", her R7), for her own story or any ship in it: no openings
 * (`realNight` empty), and once she floats her motors start and she
 * drives off across the lake to its far side, her shelter.
 * `leaksPlugged` tells the words, the scene and the sounds. Any other
 * story's spec is returned as it is.
 */
export function leaksPluggedSpec(spec: ShipSpec): ShipSpec {
  if (spec.cause !== "leaky") return spec;
  let out = pluggedSpecs.get(spec);
  if (!out) {
    out = {
      ...spec,
      leaksPlugged: true,
      realNight: [],
      headway: { startMs: 0, profile: WINTERHAVEN_PLUGGED.profile },
      shelter: { ...WINTERHAVEN_PLUGGED.shelter },
    };
    pluggedSpecs.set(spec, out);
  }
  return out;
}
