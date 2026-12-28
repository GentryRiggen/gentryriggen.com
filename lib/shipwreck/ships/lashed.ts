import type { ShipSpec } from "./types";

/** Each spec with her containers lashed down hard, cached. */
const lashedSpecs = new WeakMap<ShipSpec, ShipSpec>();

/**
 * The Tokio Express's What if "Extra-strong chains": the same wave and the
 * same rolls (the sim never reads it), but her containers hold, so no toy
 * gets out (`toys/spill.ts`, the words and the sounds read it).
 */
export function lashedSpec(spec: ShipSpec): ShipSpec {
  let out = lashedSpecs.get(spec);
  if (!out) {
    out = { ...spec, lashed: true };
    lashedSpecs.set(spec, out);
  }
  return out;
}
