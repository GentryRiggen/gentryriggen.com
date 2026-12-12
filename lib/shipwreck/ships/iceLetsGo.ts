import {
  ENDURANCE_LEAD_LAPSE,
  ENDURANCE_LEAD_PATH,
  ENDURANCE_LEAD_SHELTER,
} from "./endurance";
import type { ShipSpec } from "./types";

/** Each spec with the ice letting go, cached (the same object every time,
 *  as `specFor` caches crossovers). */
const freeSpecs = new WeakMap<ShipSpec, ShipSpec>();

/**
 * The spec with the ice letting go (the Endurance's What if "The ice lets
 * go", her R8), for her own story or any ship in it: no squeeze, no
 * openings (`realNight` empty), no hold (no `iceGrip`), her light never
 * cut (no `blackout.atT`), nothing carried off her (no `cargoOff`); her
 * clock runs the What if's lapse, her way is the lead's path straight
 * ahead, and her shelter is the open water beyond the pack. `iceLetsGo`
 * tells the words, the scene and the sounds. Any other story's spec is
 * returned as it is.
 */
export function iceLetsGoSpec(spec: ShipSpec): ShipSpec {
  if (spec.cause !== "crushed") return spec;
  let out = freeSpecs.get(spec);
  if (!out) {
    const blackout = spec.blackout ? { ...spec.blackout } : undefined;
    if (blackout) delete blackout.atT;
    out = {
      ...spec,
      iceLetsGo: true,
      realNight: [],
      iceGrip: undefined,
      cargoOff: undefined,
      clockLapse: ENDURANCE_LEAD_LAPSE,
      blackout,
      // Only the lead's path (no drift rule of the ship's own).
      headway: { startMs: 0, path: ENDURANCE_LEAD_PATH },
      shelter: { ...ENDURANCE_LEAD_SHELTER },
    };
    freeSpecs.set(spec, out);
  }
  return out;
}
