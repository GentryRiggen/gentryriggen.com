import {
  FELICITY_CALM_LAPSE,
  FELICITY_CALM_PATH,
  FELICITY_CALM_SHELTER,
} from "./felicity";
import {
  TRIUMPH_CALM_LAPSE,
  TRIUMPH_CALM_PATH,
  TRIUMPH_CALM_SHELTER,
} from "./triumph";
import type { ShipSpec } from "./types";

/** Each spec with no fire, cached (the same object every time, as
 *  `specFor` caches crossovers). */
const calmSpecs = new WeakMap<ShipSpec, ShipSpec>();

/** The stories with the What if "The fire never starts": the Carnival
 *  Triumph's (adrift) and the Felicity Ace's (her car fire). */
export function hasFireNeverStarts(spec: Pick<ShipSpec, "cause">): boolean {
  return spec.cause === "adrift" || spec.cause === "carfire";
}

/** Each such story's calm voyage: its lapse, its way and its port. */
function calmVoyage(spec: ShipSpec) {
  return spec.cause === "carfire"
    ? {
        lapse: FELICITY_CALM_LAPSE,
        path: FELICITY_CALM_PATH,
        shelter: FELICITY_CALM_SHELTER,
      }
    : {
        lapse: TRIUMPH_CALM_LAPSE,
        path: TRIUMPH_CALM_PATH,
        shelter: TRIUMPH_CALM_SHELTER,
      };
}

/**
 * The spec with no fire, for her own story or any ship in it: her lights
 * never go out (no `blackout.atT`), no bilge water lists her (no
 * `heel.muster`), her clock runs the calm lapse, her way is the calm path
 * straight on to the pier, and her shelter is the port she was bound for.
 * The Carnival Triumph's (her R11): Monday morning in Galveston, Texas. The
 * Felicity Ace's (her R10): no cooling water and no Day-14 openings (her
 * `hoses`, `realNight` and `calmTow` dropped), Davisville, Rhode Island
 * about a week later. `fireNeverStarts` tells the words, the scene and the
 * sounds. Any other story's spec is returned as it is.
 */
export function fireNeverStartsSpec(spec: ShipSpec): ShipSpec {
  if (!hasFireNeverStarts(spec)) return spec;
  let out = calmSpecs.get(spec);
  if (!out) {
    const blackout = spec.blackout ? { ...spec.blackout } : undefined;
    if (blackout) delete blackout.atT;
    const heel = spec.heel ? { ...spec.heel } : undefined;
    if (heel) delete heel.muster;
    const voyage = calmVoyage(spec);
    const carFire =
      spec.cause === "carfire"
        ? {
            hoses: undefined,
            realNight: [],
            calmTow: undefined,
            sceneBoats: undefined,
          }
        : {};
    out = {
      ...spec,
      ...carFire,
      fireNeverStarts: true,
      clockLapse: voyage.lapse,
      blackout,
      heel: heel && Object.keys(heel).length > 0 ? heel : undefined,
      headway: {
        ...spec.headway,
        startMs: spec.headway?.startMs ?? 0,
        path: voyage.path,
      },
      shelter: { ...voyage.shelter },
    };
    calmSpecs.set(spec, out);
  }
  return out;
}
