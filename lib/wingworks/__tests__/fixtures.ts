// Shared test planes. testPlane() is the starter plane (Task 9's
// starterPlane); the others are the bad builds the flight tests fly.
import { rotatePart, swapCockpit, type PlaneDesign } from "../build/design";
import {
  GEAR,
  NOSE_PROP,
  TAIL,
  TANK,
  WINGS,
  buildPlane,
  starterPlane,
  type BuildStep,
} from "../starter";

function build(steps: BuildStep[]): PlaneDesign {
  return buildPlane("test", "Test plane", 1, steps);
}

/** The starter plane (see lib/wingworks/starter.ts). */
export function testPlane(): PlaneDesign {
  return starterPlane("test", 1);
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
 * cone), turned round (pose 1): it faces aft, so its thrust pulls the plane
 * backwards. (In pose 0 it would be a pusher, pushing the plane forward.)
 */
export function backwardsPropPlane(): PlaneDesign {
  const d = build([
    WINGS,
    { part: "propeller", on: "cockpit", socket: "tail" },
    GEAR,
    TANK,
  ]);
  const prop = d.parts.find((p) => p.part === "propeller")!;
  return rotatePart(d, prop.uid, d.updatedAt);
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

/** The starter minus its fin and tailplanes: the bare tail cone is left. */
export function noTailPlane(): PlaneDesign {
  return build([NOSE_PROP, WINGS, TAIL[0], GEAR, TANK]);
}

/** The starter minus its fin (the tailplanes stay). */
export function noFinPlane(): PlaneDesign {
  return build([NOSE_PROP, WINGS, TAIL[0], TAIL[2], GEAR, TANK]);
}

/**
 * Slow to get going but able to fly: the big wings carrying a small tank
 * each, on only the starter's propeller.
 */
export function slowStartPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, part: "wing-big", key: "wing" },
    { part: "tank-small", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    GEAR,
    TANK,
  ]);
}

/** The starter with a jet under each wing instead of the propeller. */
export function jetPlane(): PlaneDesign {
  return build([
    { ...WINGS, key: "wing" },
    { part: "jet", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    GEAR,
    TANK,
  ]);
}

/** The jet plane minus its fin and tailplanes (the tail cone stays). */
export function jetNoTailPlane(): PlaneDesign {
  return build([
    { ...WINGS, key: "wing" },
    { part: "jet", on: "wing", socket: "under", mirror: true },
    TAIL[0],
    GEAR,
    TANK,
  ]);
}

/**
 * A delta-wing jet: a body ahead of the cockpit with a nose cone, a big
 * tank and the nose wheels, the delta wings on the cockpit with big wheels
 * under them, the jet behind the cockpit and a big fin (or `fin`) on its
 * roof.
 */
export function deltaJetPlane(
  fin: "fin-big" | "tail-fin" = "fin-big"
): PlaneDesign {
  return build([
    { part: "fuselage", on: "cockpit", socket: "nose", key: "body" },
    { part: "nose-cone", on: "body", socket: "back" },
    { part: "tank-big", on: "body", socket: "top" },
    { part: "wheels-small", on: "body", socket: "bottom" },
    { ...WINGS, part: "wing-delta", key: "wing" },
    { part: "wheels-big", on: "wing", socket: "under", mirror: true },
    { part: "jet", on: "cockpit", socket: "tail" },
    { part: fin, on: "cockpit", socket: "top" },
  ]);
}

/**
 * Two twin propellers under the big wings (none on the nose: a nose cone
 * there), the starter's tail and wheels and a big tank on the roof.
 */
export function twinPropPlane(): PlaneDesign {
  return build([
    { part: "nose-cone", on: "cockpit", socket: "nose" },
    { ...WINGS, part: "wing-big", key: "wing" },
    { part: "twin-prop", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    GEAR,
    { part: "tank-big", on: "cockpit", socket: "top" },
  ]);
}

/** The starter with the biplane wings instead of the small ones. */
export function biplanePlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, part: "wing-biplane" },
    ...TAIL,
    GEAR,
    TANK,
  ]);
}

/** The starter with a skid under the cockpit instead of its wheels. */
export function skidPlane(): PlaneDesign {
  return build([NOSE_PROP, WINGS, ...TAIL, { ...GEAR, part: "skid" }, TANK]);
}

/** The starter with big (rough-ground) wheels instead of the small ones. */
export function bigWheelsPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    WINGS,
    ...TAIL,
    { ...GEAR, part: "wheels-big" },
    TANK,
  ]);
}

/**
 * A balloon on each wing tip of the starter (its roof holds the tank, and a
 * balloon there would hit the propeller).
 */
export function balloonPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, key: "wing" },
    { part: "balloon", on: "wing", socket: "tip", mirror: true },
    ...TAIL,
    GEAR,
    TANK,
  ]);
}

/**
 * The starter minus its wings, propeller and tank (no engine, no fuel),
 * with a balloon on the cockpit's roof.
 */
export function wingsOffBalloonPlane(): PlaneDesign {
  return build([
    ...TAIL,
    GEAR,
    { part: "balloon", on: "cockpit", socket: "top" },
  ]);
}

/**
 * Three balloons (on the roof and both wing tips) on the starter's wings,
 * tail and wheels: no engine, no fuel.
 */
export function threeBalloonPlane(): PlaneDesign {
  return build([
    { ...WINGS, key: "wing" },
    { part: "balloon", on: "wing", socket: "tip", mirror: true },
    ...TAIL,
    GEAR,
    { part: "balloon", on: "cockpit", socket: "top" },
  ]);
}

/** The starter with a booster under each wing. */
export function boosterPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, key: "wing" },
    { part: "booster", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    GEAR,
    TANK,
  ]);
}

/** The starter with boosters under the wings instead of a propeller or tank. */
export function rocketsOnlyPlane(): PlaneDesign {
  return build([
    { part: "nose-cone", on: "cockpit", socket: "nose" },
    { ...WINGS, key: "wing" },
    { part: "booster", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    GEAR,
  ]);
}

/** The starter with its tank under the wings and a parachute on the roof. */
export function chutePlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, key: "wing" },
    { part: "tank-small", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    GEAR,
    { part: "parachute", on: "cockpit", socket: "top" },
  ]);
}

/** The starter with floats under the wings instead of its wheels. */
export function floatPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, key: "wing" },
    { part: "floats", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    TANK,
  ]);
}

/** The starter (wheels and all) with floats under the wings too. */
export function amphibianPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, key: "wing" },
    { part: "floats", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    GEAR,
    TANK,
  ]);
}

/**
 * A heavy plane under a parachute: the big cockpit, a long body ahead with
 * the propeller, a big tank under it and big cargo on top, big wings with
 * tanks, the tail on a body behind and the parachute on its roof.
 */
export function heavyChutePlane(): PlaneDesign {
  const d = build([
    { part: "fuselage-long", on: "cockpit", socket: "nose", key: "nose" },
    { part: "propeller", on: "nose", socket: "back" },
    { part: "tank-big", on: "nose", socket: "bottom-f" },
    { part: "cargo-big", on: "nose", socket: "top-f" },
    { ...WINGS, part: "wing-big", key: "wing" },
    { part: "tank-small", on: "wing", socket: "under", mirror: true },
    { part: "fuselage", on: "cockpit", socket: "tail", key: "aft" },
    { part: "tail-cone", on: "aft", socket: "back", key: "cone" },
    { part: "tail-fin", on: "cone", socket: "fin" },
    { part: "tailplane", on: "cone", socket: "plane-r", mirror: true },
    { part: "parachute", on: "aft", socket: "top" },
    { part: "wheels-big", on: "cockpit", socket: "bottom" },
  ]);
  const r = swapCockpit(d, "cockpit-big", d.updatedAt);
  if (!r.ok) throw new Error(`big cockpit: ${r.reason}`);
  return r.design;
}
