import { v3 } from "../math";
import type { PartDef, PartGroup, PartId, Socket } from "./types";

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
      sock("tip", 0, 0, WING_SMALL_SPAN / 2, Z),
      sock("under", 0, -0.06, 0.9, NY),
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
      sock("tip", 0, 0, WING_BIG_SPAN / 2, Z),
      sock("under", 0, -0.07, 1.1, NY),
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
