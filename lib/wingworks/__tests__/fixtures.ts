// Shared test planes. testPlane() is the starter plane (Task 9's
// starterPlane); the others are the bad builds the flight tests fly.
import {
  placePart,
  rotatePart,
  swapCockpit,
  type PlaneDesign,
} from "../build/design";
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

/**
 * Rockets only, but just one booster, on the right side of a wedge nose: so
 * close to the middle that the weight hardly leans, but its push swerves
 * the plane off the runway.
 */
export function oneBoosterPlane(): PlaneDesign {
  return build([
    { part: "wedge", on: "cockpit", socket: "nose", key: "wedge" },
    { ...WINGS, key: "wing" },
    { part: "booster", on: "wedge", socket: "right" },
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

// Crazy builds (crazy.sim.test.ts): what an eight-year-old makes once every
// part is open. Each one flies, or the hangar says why it can't.

/**
 * The starter with a balloon on each wing tip, a booster under each wing
 * and its propeller.
 */
export function balloonBoosterPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, key: "wing" },
    { part: "balloon", on: "wing", socket: "tip", mirror: true },
    { part: "booster", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    GEAR,
    TANK,
  ]);
}

/**
 * Five balloons and nothing else: the cockpit with a long body ahead and
 * one behind to hang them on, a balloon each side of the cockpit, one on
 * the nose and two at the back. No wings, engine, tank or wheels.
 */
export function fiveBalloonPlane(): PlaneDesign {
  return build([
    { part: "fuselage-long", on: "cockpit", socket: "nose", key: "nose" },
    { part: "fuselage-long", on: "cockpit", socket: "tail", key: "aft" },
    { part: "balloon", on: "cockpit", socket: "wing-r", mirror: true },
    { part: "balloon", on: "nose", socket: "back" },
    { part: "balloon", on: "aft", socket: "right-b", mirror: true },
  ]);
}

/** The biplane with a jet on the nose instead of the propeller. */
export function biplaneJetPlane(): PlaneDesign {
  return build([
    { part: "jet", on: "cockpit", socket: "nose" },
    { ...WINGS, part: "wing-biplane" },
    ...TAIL,
    GEAR,
    TANK,
  ]);
}

/**
 * Delta wings with a jet under each, a booster on the cockpit's tail and
 * a big fin on its roof; a body ahead with a nose cone, a big tank and the
 * nose wheels, big wheels under the cockpit.
 */
export function deltaRocketPlane(): PlaneDesign {
  return build([
    { part: "fuselage", on: "cockpit", socket: "nose", key: "body" },
    { part: "nose-cone", on: "body", socket: "back" },
    { part: "tank-big", on: "body", socket: "top" },
    { part: "wheels-small", on: "body", socket: "bottom" },
    { ...WINGS, part: "wing-delta", key: "wing" },
    { part: "jet", on: "wing", socket: "under", mirror: true },
    { part: "wheels-big", on: "cockpit", socket: "bottom" },
    { part: "booster", on: "cockpit", socket: "tail" },
    { part: "fin-big", on: "cockpit", socket: "top" },
  ]);
}

/** The float plane with a balloon on each wing tip. */
export function floatBalloonPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, key: "wing" },
    { part: "floats", on: "wing", socket: "under", mirror: true },
    { part: "balloon", on: "wing", socket: "tip", mirror: true },
    ...TAIL,
    TANK,
  ]);
}

/**
 * Floats and one balloon, no engine: a nose cone, the small wings with a
 * float under each, the tail, and a balloon on the roof that can't carry
 * it all.
 */
export function floatOneBalloonPlane(): PlaneDesign {
  return build([
    { part: "nose-cone", on: "cockpit", socket: "nose" },
    { ...WINGS, key: "wing" },
    { part: "floats", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    { part: "balloon", on: "cockpit", socket: "top" },
  ]);
}

/**
 * The big cockpit with a long body ahead (a nose cone on it), the big
 * wings with a twin propeller under each and one on each tip, the
 * starter's tail, big wheels and a big tank.
 */
export function fourTwinPlane(): PlaneDesign {
  const d = build([
    { part: "fuselage-long", on: "cockpit", socket: "nose", key: "body" },
    { part: "nose-cone", on: "body", socket: "back" },
    { ...WINGS, part: "wing-big", key: "wing" },
    ...TAIL,
    { part: "wheels-big", on: "cockpit", socket: "bottom" },
    { part: "tank-big", on: "cockpit", socket: "top" },
  ]);
  const r = swapCockpit(d, "cockpit-big", d.updatedAt);
  if (!r.ok) throw new Error(`big cockpit: ${r.reason}`);
  const wing = r.design.parts.find((p) => p.part === "wing-big")!;
  let out = r.design;
  let n = 0;
  for (const socket of ["under", "tip"]) {
    const placed = placePart(out, "twin-prop", wing.uid, socket, {
      mirror: true,
      uid: () => `twin${++n}`,
      now: out.updatedAt,
    });
    if (!placed.ok) throw new Error(`twin on ${socket}: ${placed.reason}`);
    out = placed.design;
  }
  return out;
}

/** Only a parachute and wheels on the cockpit: nothing pushes it. */
export function chuteOnlyPlane(): PlaneDesign {
  return build([{ part: "parachute", on: "cockpit", socket: "top" }, GEAR]);
}

/** The starter with one balloon, on its right wing tip only. */
export function oneTipBalloonPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, key: "wing" },
    { part: "balloon", on: "wing", socket: "tip" },
    ...TAIL,
    GEAR,
    TANK,
  ]);
}

/** The float plane with one float, under its right wing only. */
export function oneFloatPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, key: "wing" },
    { part: "floats", on: "wing", socket: "under" },
    ...TAIL,
    TANK,
  ]);
}

// The delivery builds (jobs.sim.test.ts): each made only of parts open
// when its job opens.

/** The starter with a cargo box on the back of its tail cone (3 units). */
export function haulerPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    WINGS,
    ...TAIL,
    GEAR,
    TANK,
    { part: "cargo-box", on: "cone", socket: "back" },
  ]);
}

/**
 * Quick, from the starting kit: big wings with a propeller on each tip as
 * well as the nose, a small tank under each wing and on the roof, and a
 * cargo box on the back of the tail cone (3 units).
 */
export function speedyHaulerPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, part: "wing-big", key: "wing" },
    { part: "propeller", on: "wing", socket: "tip", mirror: true },
    { part: "tank-small", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    GEAR,
    TANK,
    { part: "cargo-box", on: "cone", socket: "back" },
  ]);
}

/**
 * Quick with the big tank (1 star): big wings, three propellers (nose and
 * tips), the big tank on the roof and a cargo box under each wing (5
 * units).
 */
export function fastFreighterPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, part: "wing-big", key: "wing" },
    { part: "propeller", on: "wing", socket: "tip", mirror: true },
    { part: "cargo-box", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    GEAR,
    { part: "tank-big", on: "cockpit", socket: "top" },
  ]);
}

/**
 * Lifts four units with the starting kit alone (no clever parts): big
 * wings, three propellers, a cargo box under each wing and small tanks on
 * the roof and the back of the tail cone (5 units).
 */
export function heavyLifterPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, part: "wing-big", key: "wing" },
    { part: "propeller", on: "wing", socket: "tip", mirror: true },
    { part: "cargo-box", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    GEAR,
    TANK,
    { part: "tank-small", on: "cone", socket: "back" },
  ]);
}

/**
 * Small wings carrying a lot (1 star, the starting kit and the big tank):
 * three propellers (nose and tips), a cargo box under each wing and the big
 * tank on the roof (4 units). The hangar calls it ready, but its stall is
 * high: it meets the runway faster than a light plane ever does.
 */
export function smallWingFreighterPlane(): PlaneDesign {
  return build([
    NOSE_PROP,
    { ...WINGS, key: "wing" },
    { part: "propeller", on: "wing", socket: "tip", mirror: true },
    { part: "cargo-box", on: "wing", socket: "under", mirror: true },
    ...TAIL,
    GEAR,
    { part: "tank-big", on: "cockpit", socket: "top" },
  ]);
}
