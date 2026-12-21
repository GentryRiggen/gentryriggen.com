import { v3 } from "../math";
import type { PartDef, PartGroup, PartId, Socket } from "./types";

const GRAVITY = 9.81;

const X = v3(1, 0, 0);
const NX = v3(-1, 0, 0);
const Y = v3(0, 1, 0);
const NY = v3(0, -1, 0);
const Z = v3(0, 0, 1);
const NZ = v3(0, 0, -1);

/**
 * Wings are set at a small incidence (leading edge up) relative to the
 * tailplane, as on real planes: the tail's stability then trims the plane
 * at a flying angle of attack instead of at zero lift.
 */
const WING_INCIDENCE = (3 * Math.PI) / 180;
const WING_NORMAL = v3(-Math.sin(WING_INCIDENCE), Math.cos(WING_INCIDENCE), 0);
const WING_CHORD = v3(Math.cos(WING_INCIDENCE), Math.sin(WING_INCIDENCE), 0);

const sock = (
  id: string,
  x: number,
  y: number,
  z: number,
  normal: Socket["normal"],
  mirror?: string
): Socket =>
  mirror
    ? { id, pos: v3(x, y, z), normal, mirror }
    : { id, pos: v3(x, y, z), normal };

// Wings are modelled as the RIGHT wing: root at -z, tip at +z, chord +x,
// lift normal +y. The left twin is a mirror (see build/layout.ts). Wings and
// tailplanes come in pairs that act as one wing of twice the span, so their
// aspect ratio is the pair's: (2 * span)^2 / (2 * area).
const WING_SMALL_SPAN = 3.6;
const WING_BIG_SPAN = 4.4;
const WING_DELTA_SPAN = 3;
const WING_BIPLANE_SPAN = 3.6;
/**
 * The biplane's lower panel: its height and the span to its tip, from the
 * part's origin (components/wingworks/look/partShapes/wings.ts draws it).
 */
const BIPLANE_LOWER_Y = -0.72;
const BIPLANE_LOWER_TIP = 1.62;

/**
 * A wing's drawn leading edge (part-local x) at span position z: linear from
 * the root to the tip, the same numbers wingPanel is given in
 * components/wingworks/look/partShapes/wings.ts.
 */
function leAt(
  z0: number,
  z1: number,
  rootLe: number,
  tipLe: number,
  z: number
): number {
  return rootLe + (tipLe - rootLe) * ((z - z0) / (z1 - z0));
}
/** The plain wings: z from -half - 0.12 to half, le chord/2 to -16% chord. */
const plainLe = (span: number, chord: number, z: number) =>
  leAt(-span / 2 - 0.12, span / 2, chord / 2, chord / 2 - chord * 0.16, z);
const biplaneLe = (z: number) => leAt(-1.92, 1.62, 0.6, 0.52, z);
const deltaLe = (z: number) => leAt(-1.62, 1.5, 1.45, -0.2, z);

const withFront = (s: Socket, front: number): Socket => ({ ...s, front });

export const PARTS: Record<PartId, PartDef> = {
  cockpit: {
    id: "cockpit",
    group: "body",
    size: v3(2.2, 1.2, 1.1),
    mass: 140,
    mount: null,
    sockets: [
      sock("nose", 1.1, 0, 0, X),
      sock("tail", -1.1, 0, 0, NX),
      sock("wing-r", 0, 0, 0.55, Z, "wing-l"),
      sock("wing-l", 0, 0, -0.55, NZ, "wing-r"),
      sock("top", 0, 0.6, 0, Y),
      sock("bottom", 0, -0.6, 0, NY),
    ],
    poses: 1,
    dragArea: 0.08,
    strength: 30,
    cockpit: true,
    cargoUnits: 1,
    unlockStars: 0,
  },
  fuselage: {
    id: "fuselage",
    group: "body",
    size: v3(2, 0.9, 0.9),
    mass: 60,
    mount: sock("front", 1, 0, 0, X),
    sockets: [
      sock("front", 1, 0, 0, X),
      sock("back", -1, 0, 0, NX),
      sock("right", 0, 0, 0.45, Z, "left"),
      sock("left", 0, 0, -0.45, NZ, "right"),
      sock("top", 0, 0.45, 0, Y),
      sock("bottom", 0, -0.45, 0, NY),
    ],
    poses: 4,
    dragArea: 0.04,
    strength: 28,
    unlockStars: 0,
  },
  "cockpit-big": {
    id: "cockpit-big",
    group: "body",
    size: v3(3, 1.6, 1.5),
    mass: 220,
    mount: null,
    // The same socket ids as the cockpit, at the big one's faces, so a swap
    // keeps every part on its socket.
    sockets: [
      sock("nose", 1.5, 0, 0, X),
      sock("tail", -1.5, 0, 0, NX),
      sock("wing-r", 0, 0, 0.75, Z, "wing-l"),
      sock("wing-l", 0, 0, -0.75, NZ, "wing-r"),
      sock("top", 0, 0.8, 0, Y),
      sock("bottom", 0, -0.8, 0, NY),
    ],
    poses: 1,
    dragArea: 0.14,
    strength: 34,
    cockpit: true,
    cargoUnits: 3,
    unlockStars: 0,
  },
  "fuselage-long": {
    id: "fuselage-long",
    group: "body",
    size: v3(3.6, 0.9, 0.9),
    mass: 95,
    mount: sock("front", 1.8, 0, 0, X),
    sockets: [
      sock("front", 1.8, 0, 0, X),
      sock("back", -1.8, 0, 0, NX),
      sock("right-f", 0.9, 0, 0.45, Z, "left-f"),
      sock("left-f", 0.9, 0, -0.45, NZ, "right-f"),
      sock("right-b", -0.9, 0, 0.45, Z, "left-b"),
      sock("left-b", -0.9, 0, -0.45, NZ, "right-b"),
      sock("top-f", 0.9, 0.45, 0, Y),
      sock("top-b", -0.9, 0.45, 0, Y),
      sock("bottom-f", 0.9, -0.45, 0, NY),
      sock("bottom-b", -0.9, -0.45, 0, NY),
    ],
    poses: 4,
    dragArea: 0.07,
    strength: 28,
    unlockStars: 0,
  },
  wedge: {
    id: "wedge",
    group: "body",
    size: v3(1.6, 0.7, 1.2),
    mass: 40,
    mount: sock("front", 0.8, 0, 0, X),
    sockets: [
      sock("back", -0.8, 0, 0, NX),
      sock("right", 0, 0, 0.6, Z, "left"),
      sock("left", 0, 0, -0.6, NZ, "right"),
      sock("top", 0, 0.35, 0, Y),
      sock("bottom", 0, -0.35, 0, NY),
    ],
    poses: 4,
    dragArea: 0.035,
    strength: 26,
    // A sloped top makes it a small lifting body.
    surface: { area: 1.2, normal: Y, chord: X, aspect: 0.8, stallDeg: 30 },
    unlockStars: 0,
  },
  "nose-cone": {
    id: "nose-cone",
    group: "body",
    size: v3(0.8, 0.9, 0.9),
    mass: 12,
    mount: sock("back", -0.4, 0, 0, NX),
    sockets: [sock("tip", 0.4, 0, 0, X)],
    poses: 4,
    dragArea: 0.02,
    strength: 24,
    unlockStars: 0,
  },
  "tail-cone": {
    id: "tail-cone",
    group: "tail",
    size: v3(1.6, 0.8, 0.8),
    mass: 18,
    mount: sock("front", 0.8, 0, 0, X),
    sockets: [
      sock("fin", -0.2, 0.4, 0, Y),
      sock("plane-r", -0.5, 0, 0.4, Z, "plane-l"),
      sock("plane-l", -0.5, 0, -0.4, NZ, "plane-r"),
      sock("back", -0.8, 0, 0, NX),
    ],
    poses: 1,
    dragArea: 0.02,
    strength: 24,
    unlockStars: 0,
  },
  "wing-small": {
    id: "wing-small",
    group: "wings",
    size: v3(1.4, 0.12, WING_SMALL_SPAN),
    mass: 22,
    mount: sock("root", 0, 0, -WING_SMALL_SPAN / 2, NZ),
    sockets: [
      withFront(
        sock("tip", 0, 0, WING_SMALL_SPAN / 2, Z),
        plainLe(WING_SMALL_SPAN, 1.4, WING_SMALL_SPAN / 2)
      ),
      withFront(
        sock("under", 0, -0.06, 0.9, NY),
        plainLe(WING_SMALL_SPAN, 1.4, 0.9)
      ),
    ],
    poses: 1,
    dragArea: 0.01,
    strength: 22,
    surface: {
      area: 5,
      normal: WING_NORMAL,
      chord: WING_CHORD,
      aspect: (2 * WING_SMALL_SPAN) ** 2 / (2 * 5),
    },
    unlockStars: 0,
  },
  "wing-big": {
    id: "wing-big",
    group: "wings",
    size: v3(1.8, 0.14, WING_BIG_SPAN),
    mass: 36,
    mount: sock("root", 0, 0, -WING_BIG_SPAN / 2, NZ),
    sockets: [
      withFront(
        sock("tip", 0, 0, WING_BIG_SPAN / 2, Z),
        plainLe(WING_BIG_SPAN, 1.8, WING_BIG_SPAN / 2)
      ),
      withFront(
        sock("under", 0, -0.07, 1.1, NY),
        plainLe(WING_BIG_SPAN, 1.8, 1.1)
      ),
    ],
    poses: 1,
    dragArea: 0.015,
    strength: 24,
    surface: {
      area: 8,
      normal: WING_NORMAL,
      chord: WING_CHORD,
      aspect: (2 * WING_BIG_SPAN) ** 2 / (2 * 8),
    },
    unlockStars: 0,
  },
  "wing-delta": {
    id: "wing-delta",
    group: "wings",
    size: v3(3, 0.14, WING_DELTA_SPAN),
    mass: 40,
    mount: sock("root", 0, 0, -WING_DELTA_SPAN / 2, NZ),
    sockets: [
      withFront(
        sock("tip", 0, 0, WING_DELTA_SPAN / 2, Z),
        deltaLe(WING_DELTA_SPAN / 2)
      ),
      withFront(sock("under", 0, -0.07, 0.75, NY), deltaLe(0.75)),
    ],
    poses: 1,
    dragArea: 0.012,
    strength: 30,
    surface: {
      area: 7,
      normal: WING_NORMAL,
      chord: WING_CHORD,
      aspect: 1.6,
      stallDeg: 26,
    },
    unlockStars: 0,
  },
  "wing-biplane": {
    id: "wing-biplane",
    group: "wings",
    size: v3(1.4, 1.6, WING_BIPLANE_SPAN),
    mass: 46,
    mount: sock("root", 0, 0, -WING_BIPLANE_SPAN / 2, NZ),
    sockets: [
      // On the lower panel's tip, so a tip tank sits on a real wing tip.
      withFront(
        sock("tip", 0, BIPLANE_LOWER_Y, BIPLANE_LOWER_TIP, Z),
        biplaneLe(BIPLANE_LOWER_TIP)
      ),
      withFront(sock("under", 0, -0.8, 0.9, NY), biplaneLe(0.9)),
    ],
    poses: 1,
    dragArea: 0.03,
    strength: 22,
    // Two stacked panels count as one surface; the 15% interference cost
    // is already taken off the area.
    surface: {
      area: 9,
      normal: WING_NORMAL,
      chord: WING_CHORD,
      aspect: (2 * WING_BIPLANE_SPAN) ** 2 / (2 * 5),
    },
    unlockStars: 0,
  },
  "tail-fin": {
    id: "tail-fin",
    group: "tail",
    size: v3(0.9, 1, 0.1),
    mass: 6,
    mount: sock("base", 0, -0.5, 0, NY),
    sockets: [],
    poses: 1,
    dragArea: 0.005,
    strength: 18,
    surface: { area: 1.6, normal: Z, chord: X, aspect: 1.2 },
    unlockStars: 0,
  },
  "fin-big": {
    id: "fin-big",
    group: "tail",
    size: v3(1.3, 1.7, 0.1),
    mass: 11,
    mount: sock("base", 0, -0.85, 0, NY),
    sockets: [],
    poses: 1,
    dragArea: 0.008,
    strength: 20,
    surface: { area: 3.2, normal: Z, chord: X, aspect: 1.4 },
    unlockStars: 0,
  },
  tailplane: {
    id: "tailplane",
    group: "tail",
    size: v3(0.8, 0.08, 1.4),
    mass: 5,
    mount: sock("root", 0, 0, -0.7, NZ),
    sockets: [],
    poses: 1,
    dragArea: 0.004,
    strength: 18,
    surface: { area: 1.1, normal: Y, chord: X, aspect: 2.8 ** 2 / 2.2 },
    unlockStars: 0,
  },
  propeller: {
    id: "propeller",
    group: "engines",
    size: v3(0.4, 1.8, 1.8),
    mass: 25,
    mount: sock("back", -0.2, 0, 0, NX),
    sockets: [],
    facing: "plane",
    // Pose 0 pulls forward wherever it goes; pose 1 is turned round.
    poses: 2,
    dragArea: 0.03,
    strength: 20,
    engine: { kind: "prop", thrust: 1000, dir: X, burn: 0.12 },
    unlockStars: 0,
  },
  "tank-small": {
    id: "tank-small",
    group: "fuel",
    size: v3(1, 0.4, 0.4),
    mass: 8,
    mount: sock("top", 0, 0.2, 0, Y),
    sockets: [],
    facing: "plane",
    poses: 4,
    dragArea: 0.02,
    strength: 20,
    fuel: 40,
    unlockStars: 0,
  },
  "wheels-small": {
    id: "wheels-small",
    group: "gear",
    size: v3(0.8, 0.8, 1),
    mass: 14,
    mount: sock("top", 0, 0.4, 0, Y),
    sockets: [],
    facing: "plane",
    poses: 1,
    dragArea: 0.03,
    strength: 14,
    wheel: { radius: 0.3 },
    unlockStars: 0,
  },
  "cargo-box": {
    id: "cargo-box",
    group: "cargo",
    size: v3(1, 0.6, 0.8),
    mass: 12,
    mount: sock("top", 0, 0.3, 0, Y),
    sockets: [],
    facing: "plane",
    poses: 2,
    dragArea: 0.04,
    strength: 20,
    cargoUnits: 2,
    unlockStars: 0,
  },
  "twin-prop": {
    id: "twin-prop",
    group: "engines",
    // The pod; its two contra-rotating propellers are drawn on the nose.
    size: v3(1.4, 0.8, 0.8),
    mass: 35,
    mount: sock("top", 0, 0.4, 0, Y),
    sockets: [],
    facing: "plane",
    poses: 1,
    dragArea: 0.05,
    strength: 20,
    engine: { kind: "prop", thrust: 1500, dir: X, burn: 0.18 },
    unlockStars: 0,
  },
  jet: {
    id: "jet",
    group: "engines",
    size: v3(2, 0.7, 0.7),
    mass: 35,
    mount: sock("top", 0, 0.35, 0, Y),
    sockets: [],
    facing: "plane",
    poses: 1,
    dragArea: 0.045,
    strength: 20,
    // Thirsty, but a pair on the starter's small tank still run 100 s at
    // full power (a big tank is what a jet wants).
    engine: { kind: "jet", thrust: 2200, dir: X, burn: 0.2 },
    unlockStars: 0,
  },
  "tank-big": {
    id: "tank-big",
    group: "fuel",
    size: v3(1.8, 0.6, 0.6),
    mass: 16,
    mount: sock("top", 0, 0.3, 0, Y),
    sockets: [],
    facing: "plane",
    poses: 4,
    dragArea: 0.03,
    strength: 20,
    fuel: 110,
    unlockStars: 0,
  },
  "tank-wing": {
    id: "tank-wing",
    group: "fuel",
    size: v3(1.6, 0.35, 0.35),
    mass: 7,
    // Its inner end fits a wing tip.
    mount: sock("inner", 0, 0, -0.175, NZ),
    sockets: [],
    facing: "plane",
    poses: 1,
    dragArea: 0.015,
    strength: 16,
    fuel: 30,
    unlockStars: 0,
  },
  "wheels-big": {
    id: "wheels-big",
    group: "gear",
    size: v3(1.2, 1.3, 1.4),
    mass: 26,
    mount: sock("top", 0, 0.65, 0, Y),
    sockets: [],
    facing: "plane",
    poses: 1,
    dragArea: 0.06,
    // Rough-ground wheels take harder hits than the small ones (14).
    strength: 20,
    wheel: { radius: 0.55, rough: true },
    unlockStars: 0,
  },
  skid: {
    id: "skid",
    group: "gear",
    size: v3(1.2, 0.3, 0.3),
    mass: 4,
    mount: sock("top", 0, 0.15, 0, Y),
    sockets: [],
    facing: "plane",
    poses: 1,
    dragArea: 0.01,
    strength: 14,
    skid: true,
    unlockStars: 0,
  },
  "cargo-big": {
    id: "cargo-big",
    group: "cargo",
    size: v3(1.8, 0.9, 1.1),
    mass: 26,
    mount: sock("top", 0, 0.45, 0, Y),
    sockets: [],
    facing: "plane",
    poses: 2,
    dragArea: 0.06,
    strength: 20,
    cargoUnits: 5,
    unlockStars: 0,
  },
  balloon: {
    id: "balloon",
    group: "clever",
    size: v3(2.6, 3.2, 2.6),
    mass: 18,
    // Sits on a top socket; stays upright on any other.
    mount: sock("bottom", 0, -1.6, 0, NY),
    sockets: [],
    facing: "plane",
    poses: 1,
    dragArea: 0.3,
    strength: 8,
    balloon: { lift: 2400 },
    unlockStars: 0,
  },
  booster: {
    id: "booster",
    group: "clever",
    size: v3(1.6, 0.45, 0.45),
    mass: 30,
    mount: sock("top", 0, 0.225, 0, Y),
    sockets: [],
    facing: "plane",
    poses: 1,
    dragArea: 0.03,
    strength: 16,
    booster: { thrust: 4000, burn: 4, dir: X },
    unlockStars: 0,
  },
  parachute: {
    id: "parachute",
    group: "clever",
    size: v3(0.7, 0.4, 0.7),
    mass: 10,
    mount: sock("bottom", 0, -0.2, 0, NY),
    sockets: [],
    facing: "plane",
    poses: 1,
    dragArea: 0.02,
    strength: 12,
    chute: { dragArea: 240 },
    unlockStars: 0,
  },
  floats: {
    id: "floats",
    group: "clever",
    // The pontoon and its strut: deep enough that under a wing it holds a
    // nose propeller clear of the water (and of the runway).
    size: v3(3, 1, 0.6),
    mass: 24,
    // A strut: hangs under wings or the body.
    mount: sock("top", 0, 0.5, 0, Y),
    sockets: [],
    facing: "plane",
    poses: 1,
    dragArea: 0.06,
    strength: 14,
    float: { buoyancy: 1.5 * 250 * GRAVITY },
    unlockStars: 0,
  },
};

export const PART_IDS = Object.keys(PARTS) as readonly PartId[];

export const GROUP_ORDER: readonly PartGroup[] = [
  "body",
  "wings",
  "tail",
  "engines",
  "fuel",
  "gear",
  "cargo",
  "clever",
];

export type CleverKind = "balloon" | "booster" | "parachute" | "floats";

/** Which clever trick a part does, or null for an ordinary part. */
export function cleverOf(def: PartDef): CleverKind | null {
  if (def.balloon) return "balloon";
  if (def.booster) return "booster";
  if (def.chute) return "parachute";
  if (def.float) return "floats";
  return null;
}
