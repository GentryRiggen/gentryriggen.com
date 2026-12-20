// Shared test planes. testPlane() is the starter layout (Task 9's
// starterPlane returns the same parts); the others are the bad builds the
// flight tests fly.
import {
  ROOT_UID,
  newDesign,
  placePart,
  type PlaneDesign,
} from "../build/design";
import type { PartId } from "../parts/types";

interface Step {
  part: PartId;
  /** uid of an earlier step's part (by its key), or the cockpit. */
  on: string;
  socket: string;
  mirror?: boolean;
  key?: string;
}

function build(steps: Step[]): PlaneDesign {
  let n = 0;
  let d = newDesign("test", "Test plane", 1);
  const keys = new Map<string, string>([["cockpit", ROOT_UID]]);
  for (const s of steps) {
    const owner = keys.get(s.on);
    if (!owner) throw new Error(`no part ${s.on}`);
    const r = placePart(d, s.part, owner, s.socket, {
      mirror: s.mirror === true,
      uid: () => `p${++n}`,
      now: 1,
    });
    if (!r.ok) throw new Error(`${s.part} on ${s.socket}: ${r.reason}`);
    d = r.design;
    if (s.key) keys.set(s.key, r.placed[0]);
  }
  return d;
}

const NOSE_PROP: Step = { part: "propeller", on: "cockpit", socket: "nose" };
const WINGS: Step = {
  part: "wing-small",
  on: "cockpit",
  socket: "wing-r",
  mirror: true,
};
const TAIL: Step[] = [
  { part: "tail-cone", on: "cockpit", socket: "tail", key: "cone" },
  { part: "tail-fin", on: "cone", socket: "fin" },
  { part: "tailplane", on: "cone", socket: "plane-r", mirror: true },
];
const GEAR: Step = { part: "wheels-small", on: "cockpit", socket: "bottom" };
const TANK: Step = { part: "tank-small", on: "cockpit", socket: "top" };

/**
 * The starter plane: cockpit, propeller on the nose, two small wings, a
 * tail cone with a fin and two tailplanes, wheels under the cockpit and a
 * small tank on top.
 */
export function testPlane(): PlaneDesign {
  return build([NOSE_PROP, WINGS, ...TAIL, GEAR, TANK]);
}

/** The starter without its wings (tailplanes only). */
export function noWingsPlane(): PlaneDesign {
  return build([NOSE_PROP, ...TAIL, GEAR, TANK]);
}

/** One small wing on the right, mirror off. */
export function oneWingPlane(): PlaneDesign {
  return build([NOSE_PROP, { ...WINGS, mirror: false }, ...TAIL, GEAR, TANK]);
}

/** Mildly lopsided: a big wing on the right, a small one on the left. */
export function lopsidedPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { part: "wing-big", on: "cockpit", socket: "wing-r" },
    { part: "wing-small", on: "cockpit", socket: "wing-l" },
    ...TAIL,
    GEAR,
    TANK,
  ]);
}

/**
 * The propeller on the cockpit's tail socket instead of the nose (no tail
 * cone): it faces aft, so its thrust pulls the plane backwards.
 */
export function backwardsPropPlane(): PlaneDesign {
  return build([
    WINGS,
    { part: "propeller", on: "cockpit", socket: "tail" },
    GEAR,
    TANK,
  ]);
}

/** The starter with no wheels: it sits on its belly. */
export function noWheelsPlane(): PlaneDesign {
  return build([NOSE_PROP, WINGS, ...TAIL, TANK]);
}

/**
 * The starter with a small tank under each wing, out toward the tip (Task 7
 * tears a wing and its tank off together).
 */
export function wingTankPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, key: "wing" },
    { part: "tank-small", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    GEAR,
    TANK,
  ]);
}

/** The starter with the big wings instead of the small ones. */
export function bigWingPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, part: "wing-big" },
    ...TAIL,
    GEAR,
    TANK,
  ]);
}

/**
 * Tanks hung on the nose: a fuselage on the cockpit's nose carries the
 * propeller at its front and a small tank under it (none on the cockpit).
 */
export function noseHeavyPlane(): PlaneDesign {
  return build([
    { part: "fuselage", on: "cockpit", socket: "nose", key: "nose" },
    { part: "propeller", on: "nose", socket: "back" },
    { part: "tank-small", on: "nose", socket: "bottom" },
    WINGS,
    ...TAIL,
    GEAR,
  ]);
}

/** The starter's tank moved off the cockpit onto the back of the tail. */
export function tailHeavyPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    WINGS,
    ...TAIL,
    { part: "tank-small", on: "cone", socket: "back" },
    GEAR,
  ]);
}

/**
 * Far too heavy for one propeller: the nose-heavy plane's fuselage with a
 * tank above and below, tanks under both wings, another fuselage behind the
 * cockpit carrying the tail and two cargo boxes.
 */
export function tooHeavyPlane(): PlaneDesign {
  return build([
    { part: "fuselage", on: "cockpit", socket: "nose", key: "nose" },
    { part: "propeller", on: "nose", socket: "back" },
    { part: "tank-small", on: "nose", socket: "bottom" },
    { part: "tank-small", on: "nose", socket: "top" },
    { ...WINGS, key: "wing" },
    { part: "tank-small", on: "wing", socket: "under", mirror: true },
    { part: "fuselage", on: "cockpit", socket: "tail", key: "aft" },
    { part: "tail-cone", on: "aft", socket: "back", key: "cone" },
    { part: "tail-fin", on: "cone", socket: "fin" },
    { part: "tailplane", on: "cone", socket: "plane-r", mirror: true },
    { part: "cargo-box", on: "aft", socket: "top" },
    { part: "cargo-box", on: "aft", socket: "bottom" },
    GEAR,
    TANK,
  ]);
}
