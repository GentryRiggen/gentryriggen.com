import {
  TRIUMPH_CALM_LAPSE,
  TRIUMPH_CALM_PATH,
  TRIUMPH_CALM_SHELTER,
} from "./triumph";
import type { ShipSpec } from "./types";

/** Each spec with no fire, cached (the same object every time, as
 *  `specFor` caches crossovers). */
const calmSpecs = new WeakMap<ShipSpec, ShipSpec>();

/**
 * The spec with no fire (the Carnival Triumph's What if "The fire never
 * starts", her R11), for her own story or any ship in it: her lights never
 * go out (no `blackout.atT`), no bilge water lists her (no `heel.muster`),
 * her clock runs the calm lapse to Monday morning, her way is the calm
 * path straight on to the pier, and her shelter is Galveston, Texas.
 * `fireNeverStarts` tells the words, the scene and the sounds. Any other
 * story's spec is returned as it is.
 */
export function fireNeverStartsSpec(spec: ShipSpec): ShipSpec {
  if (spec.cause !== "adrift") return spec;
  let out = calmSpecs.get(spec);
  if (!out) {
    const blackout = spec.blackout ? { ...spec.blackout } : undefined;
    if (blackout) delete blackout.atT;
    const heel = spec.heel ? { ...spec.heel } : undefined;
    if (heel) delete heel.muster;
    out = {
      ...spec,
      fireNeverStarts: true,
      clockLapse: TRIUMPH_CALM_LAPSE,
      blackout,
      heel: heel && Object.keys(heel).length > 0 ? heel : undefined,
      headway: {
        ...spec.headway,
        startMs: spec.headway?.startMs ?? 0,
        path: TRIUMPH_CALM_PATH,
      },
      shelter: { ...TRIUMPH_CALM_SHELTER },
    };
    calmSpecs.set(spec, out);
  }
  return out;
}
