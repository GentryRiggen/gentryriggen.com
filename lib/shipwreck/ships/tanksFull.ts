import { buildHull, hullHalfBreadth } from "../sim/geometry";
import { DORIA_DECKS, DORIA_TANK_Y } from "./doria";
import type { ShipSpec } from "./types";

/**
 * The Andrea Doria's What if "Tanks filled with sea water" (her R9): her
 * ten deep tanks, empty on the real night (fuel burned on the way, [ADo]),
 * filled with sea water as ballast before the crash. The honest physics
 * says how much less she lists.
 *
 * The tanks (ours, as `DORIA_TANK_Y`): the wing cells `deep-port` and
 * `deep-stbd`, from her tank top to `TANKS_TOP` (C Deck, ours: no source
 * gives their height), full of sea water at the tanks' permeability. The
 * ballast's weight joins her displacement at its centre (KG, LCG), laid in
 * the two cells (`cargoT`); the room left for flood water in each cell is
 * the part over the tanks, spread through the cell (the sim's cells have
 * one permeability).
 */

const TANK_CELLS = ["deep-port", "deep-stbd"] as const;
const TANK_FLOOR = DORIA_DECKS.find((d) => d.name === "Tank top")!.z;
/** The tanks' top (ours): C Deck. */
export const TANKS_TOP = DORIA_DECKS.find((d) => d.name === "C")!.z;
const RHO_T = 1.025;
const NX = 24;
const NZ = 24;

/** Volume (m³) and centroid of one side's wing cell between z0 and z1. */
function wingVolume(
  spec: ShipSpec,
  fromX: number,
  toX: number,
  z0: number,
  z1: number
): { v: number; x: number; z: number } {
  const hull = buildHull(spec);
  const dx = (toX - fromX) / NX;
  const dz = (z1 - z0) / NZ;
  let v = 0;
  let mx = 0;
  let mz = 0;
  for (let i = 0; i < NX; i += 1) {
    const x = fromX + (i + 0.5) * dx;
    for (let k = 0; k < NZ; k += 1) {
      const z = z0 + (k + 0.5) * dz;
      const w = Math.max(0, hullHalfBreadth(hull, x, z) - DORIA_TANK_Y);
      const dv = w * dx * dz;
      v += dv;
      mx += dv * x;
      mz += dv * z;
    }
  }
  return { v, x: v > 0 ? mx / v : 0, z: v > 0 ? mz / v : 0 };
}

const cache = new WeakMap<ShipSpec, ShipSpec>();

/**
 * The spec with her deep tanks full (the Doria's own spec in any story);
 * any other ship's is returned as it is.
 */
export function tanksFullSpec(spec: ShipSpec): ShipSpec {
  if (spec.id !== "doria") return spec;
  let out = cache.get(spec);
  if (out) return out;
  const cells = spec.compartments.filter((c) =>
    (TANK_CELLS as readonly string[]).includes(c.id)
  );
  if (cells.length !== 2) return spec;
  const c0 = cells[0];
  const top = Math.min(spec.depth, ...cells.map((c) => c.aftBulkheadTopZ));
  const tank = wingVolume(spec, c0.fromX, c0.toX, TANK_FLOOR, TANKS_TOP);
  const whole = wingVolume(spec, c0.fromX, c0.toX, TANK_FLOOR, top);
  const p = c0.permeability ?? 0.95;
  const perSide = tank.v * p * RHO_T;
  const added = 2 * perSide;
  const mass = spec.displacementT + added;
  const left = p * Math.max(0, 1 - tank.v / whole.v);
  out = {
    ...spec,
    displacementT: mass,
    kg: (spec.displacementT * spec.kg + added * tank.z) / mass,
    lcg: (spec.displacementT * spec.lcg + added * tank.x) / mass,
    compartments: spec.compartments.map((c) =>
      (TANK_CELLS as readonly string[]).includes(c.id)
        ? { ...c, permeability: left, cargoT: (c.cargoT ?? 0) + perSide }
        : c
    ),
  };
  cache.set(spec, out);
  return out;
}

/** The ballast the What if puts in her (t, both sides): for the words. */
export function tanksFullBallastT(spec: ShipSpec): number {
  const full = tanksFullSpec(spec);
  return full.displacementT - spec.displacementT;
}
