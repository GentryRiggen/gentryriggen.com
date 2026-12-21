// The parts' 3D shapes, built in code (no model files): rounded bodies from
// lathed profiles, tapered wings with a real airfoil section, propellers,
// a jet. Each part is drawn in its own frame from lib/wingworks's catalog
// (+x forward, +y up, +z right; wings modelled as the right wing) and stays
// inside its catalog box apart from small roots that tuck into whatever it
// is joined to (partShapes.test.ts holds them to it). Geometry is made once
// per part and shared. The pieces live by group in this folder.
import type { PartId } from "@/lib/wingworks/parts/types";
import {
  cockpit,
  cockpitBig,
  fuselage,
  fuselageLong,
  noseCone,
  tailCone,
  wedge,
} from "./body";
import { balloon, booster, chuteCanopy, floats, parachute } from "./clever";
import { jet, propeller, twinProp } from "./engines";
import { skid, wheelsBig, wheelsSmall } from "./gear";
import type { Piece } from "./shared";
import { cargoBig, cargoBox, tankBig, tankSmall, tankWing } from "./stores";
import {
  finBig,
  tailFin,
  tailplane,
  wing,
  wingBiplane,
  wingDelta,
} from "./wings";

export type { Paint, Piece } from "./shared";
export { BALLOON_RING_Y, BOOSTER_NOZZLE_X, CANOPY_HEIGHT } from "./clever";

const BUILDERS: Record<PartId, () => Piece[]> = {
  cockpit,
  fuselage,
  "nose-cone": noseCone,
  "tail-cone": tailCone,
  "wing-small": () => wing(3.6, 1.4, 0.13),
  "wing-big": () => wing(4.4, 1.8, 0.16),
  "tail-fin": tailFin,
  tailplane,
  propeller,
  "tank-small": tankSmall,
  "wheels-small": wheelsSmall,
  "cargo-box": cargoBox,
  "cockpit-big": cockpitBig,
  "fuselage-long": fuselageLong,
  wedge,
  "wing-delta": wingDelta,
  "wing-biplane": wingBiplane,
  "fin-big": finBig,
  "twin-prop": twinProp,
  jet,
  "tank-big": tankBig,
  "tank-wing": tankWing,
  "wheels-big": wheelsBig,
  skid,
  "cargo-big": cargoBig,
  balloon,
  booster,
  parachute,
  floats,
};

const cache = new Map<PartId, Piece[]>();

/** The part's pieces; made once and shared by every copy of the part. */
export function partPieces(id: PartId): Piece[] {
  let pieces = cache.get(id);
  if (!pieces) {
    pieces = BUILDERS[id]();
    for (const p of pieces) p.geometry.computeBoundingSphere();
    cache.set(id, pieces);
  }
  return pieces;
}

let canopy: Piece[] | null = null;

/** The open parachute's canopy and lines (made once, shared). */
export function canopyPieces(): Piece[] {
  if (!canopy) {
    canopy = chuteCanopy();
    for (const p of canopy) p.geometry.computeBoundingSphere();
  }
  return canopy;
}
