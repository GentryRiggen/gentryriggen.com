import type { JobKind, SeaId, SecretId } from "./ids";
import type { LandmarkId, PropId } from "./landmarks";
import { fbm, noise, ridge, smooth } from "./math";

/**
 * The five seas: how the bottom lies, what stands on it, where the race goes
 * and what is hidden. The plug hole is at 0, 0 and home is always at the +x
 * side, up on its hill. Lengths as in shapes.ts; a sea is about 940 across.
 */

/** Sea animals and oddments from Shipwreck's sea bed, about this big. */
export const ZOO_R = {
  whale: 20,
  squid: 18,
  submarine: 15,
  clam: 8,
  angler: 9,
  crab: 9,
  octopus: 6,
} as const;
export type ZooId = keyof typeof ZOO_R;

export interface Mark {
  id: LandmarkId | ZooId;
  x: number;
  z: number;
  yaw: number;
}
export interface PropLot {
  id: PropId;
  n: number;
  /** Smallest and biggest. */
  size: readonly [number, number];
  /** Hard to the wheels: how wide, for a size of 1. */
  solid?: number;
}
export interface Hidden {
  id: SecretId;
  /** Lies near this mark (its place in `marks`). */
  by: number;
  clue: string;
}
export interface SeaSpec {
  id: SeaId;
  name: string;
  /** One line, read out as the sea is picked. */
  line: string;
  shape: (x: number, z: number, r: number) => number;
  ice: (x: number, z: number) => number;
  marks: readonly Mark[];
  /** Ramps [x, z, yaw, is it the steep little one]. */
  ramps: readonly (readonly [number, number, number, boolean?])[];
  spouts: readonly (readonly [number, number])[];
  pads: readonly (readonly [number, number, number])[];
  race: { laps: number; gates: readonly (readonly [number, number])[] };
  posts: Readonly<Partial<Record<JobKind, readonly [number, number]>>>;
  lots: readonly PropLot[];
  secrets: readonly Hidden[];
  /** The canyon the sea chases you up. */
  canyon: { wind: number; bumps: number; rocks: number; wave: number };
}

export const HOLE_R = 15;
export const HOME = { x: 345, z: 0, high: 42, flat: 40 } as const;
/** The sea's top when it is all the way back: home stays dry. */
export const FULL = 36;
export const EDGE_R = 455;

const flat = () => 0;
const step = (v: number, tall: number, steep: number) => {
  const n = Math.floor(v / tall);
  return (n + smooth(1 - steep, 1, v / tall - n)) * tall;
};

export const SEAS: Readonly<Record<SeaId, SeaSpec>> = {
  coral: {
    id: "coral",
    name: "Coral Bay",
    line: "Warm sand, bright coral, and a whale who would like her sea back.",
    shape: (x, z, r) =>
      24 * smooth(25, 380, r) +
      13 * (fbm(x / 88, z / 88) - 0.42) * smooth(50, 150, r) +
      1.2 * (noise(x / 23, z / 23) - 0.5) * smooth(20, 50, r),
    ice: flat,
    marks: [
      { id: "temple", x: -40, z: -215, yaw: 0.15 },
      { id: "archreef", x: 165, z: -150, yaw: 2.5 },
      { id: "galleonribs", x: -225, z: 70, yaw: 1.2 },
      { id: "whale", x: 95, z: 165, yaw: 2.4 },
      { id: "clam", x: -120, z: -75, yaw: 0.6 },
      { id: "deeppool", x: 225, z: 165, yaw: 3.7 },
      { id: "submarine", x: -90, z: 255, yaw: -0.4 },
      { id: "crab", x: 40, z: -120, yaw: 1 },
    ],
    ramps: [
      [215, 28, 3.05],
      [95, -30, 3.4],
      [-75, 40, 0.5],
      [-160, -160, 0.8],
      [60, 270, 2.9],
      [-290, -40, 1.5, true],
      [140, 80, 1.8, true],
      [10, -290, 0.1, true],
    ],
    spouts: [
      [-185, -20],
      [20, 225],
      [110, -245],
    ],
    pads: [
      [265, -95, 3.9],
      [-250, -140, 1.0],
    ],
    race: {
      laps: 2,
      gates: [
        [265, 60],
        [185, 95],
        [85, 105],
        [5, 160],
        [-105, 175],
        [-222, 110],
        [-245, 10],
        [-205, -110],
        [-110, -195],
        [25, -205],
        [135, -190],
        [215, -95],
        [272, -20],
      ],
    },
    posts: {
      treasure: [262, -38],
      race: [270, 42],
      air: [190, -45],
      rescue: [190, 125],
      hunt: [55, -75],
      wave: [300, -115],
    },
    lots: [
      { id: "rock", n: 60, size: [2, 7], solid: 0.85 },
      { id: "braincoral", n: 34, size: [0.7, 2], solid: 1.6 },
      { id: "fancoral", n: 60, size: [0.8, 1.8] },
      { id: "tubesponge", n: 40, size: [0.8, 1.7] },
      { id: "kelp", n: 70, size: [0.7, 1.5] },
      { id: "starfish", n: 40, size: [0.7, 1.4] },
      { id: "shells", n: 40, size: [0.7, 1.4] },
      { id: "urchin", n: 30, size: [0.7, 1.3] },
    ],
    secrets: [
      {
        id: "bottle",
        by: 7,
        clue: "Somebody wrote a letter and threw it in the sea. The big crab is standing guard by it.",
      },
      {
        id: "sock",
        by: 3,
        clue: "It's stripy, it's smelly, and the whale is trying not to breathe in.",
      },
      {
        id: "tooth",
        by: 2,
        clue: "The biggest shark that ever lived bit an old wooden ship, and left something behind.",
      },
      {
        id: "goldduck",
        by: 0,
        clue: "Quack! Worth more than all the others. Look where people prayed long ago.",
      },
    ],
    canyon: { wind: 1, bumps: 0.7, rocks: 26, wave: 0 },
  },
  wrecks: {
    id: "wrecks",
    name: "Ship Graveyard",
    line: "Rusty giants with nobody home. You can drive right through them.",
    shape: (x, z, r) =>
      19 * smooth(25, 390, r) +
      8 * (fbm(x / 120 + 7, z / 120) - 0.4) * smooth(40, 140, r) -
      9 *
        smooth(0.72, 0.95, ridge(x / 190 + 2, z / 190 + 5)) *
        smooth(70, 130, r) *
        smooth(330, 250, r) +
      7 * smooth(200, 330, r),
    ice: flat,
    marks: [
      { id: "linerbow", x: -70, z: 150, yaw: 0.35 },
      { id: "linerstern", x: -235, z: -70, yaw: 2.7 },
      { id: "containers", x: 150, z: -150, yaw: 0.9 },
      { id: "crane", x: 90, z: 245, yaw: -2.6 },
      { id: "submarine", x: -60, z: -235, yaw: 0.5 },
      { id: "octopus", x: -300, z: 90, yaw: 0 },
      { id: "containers", x: -170, z: 270, yaw: 2.2 },
    ],
    ramps: [
      [205, 40, 2.95],
      [40, -90, 2.4],
      [-130, 30, 1.7],
      [-10, 75, 1.6, true],
      [-190, -190, 0.6],
      [200, 170, 2.2, true],
      [-330, -10, -1.4, true],
    ],
    spouts: [
      [-120, -140],
      [225, -235],
      [-10, 310],
    ],
    pads: [
      [270, 90, 1.9],
      [-20, -165, 3.4],
      [-200, 185, -1.7],
    ],
    race: {
      laps: 2,
      gates: [
        [262, 70],
        [215, 170],
        [115, 185],
        [25, 184],
        [-165, 117],
        [-250, 40],
        [-165, -40],
        [-150, -170],
        [-30, -175],
        [80, -100],
        [205, -75],
        [270, -15],
      ],
    },
    posts: {
      race: [268, 40],
      treasure: [262, -38],
      chase: [175, 10],
      air: [140, 60],
      hunt: [215, -110],
      wave: [300, -115],
    },
    lots: [
      { id: "rock", n: 44, size: [2, 6], solid: 0.85 },
      { id: "crate", n: 50, size: [0.8, 1.6], solid: 1.3 },
      { id: "barrel", n: 46, size: [0.8, 1.3], solid: 1.1 },
      { id: "rustplate", n: 50, size: [0.8, 1.8] },
      { id: "porthole", n: 26, size: [0.8, 1.3] },
      { id: "chainpile", n: 24, size: [0.8, 1.5] },
      { id: "kelp", n: 60, size: [0.6, 1.4] },
      { id: "starfish", n: 24, size: [0.7, 1.3] },
    ],
    secrets: [
      {
        id: "bell",
        by: 0,
        clue: "Ding! It rang at the front of a big ship. The front of that ship is still here.",
      },
      {
        id: "wheel",
        by: 1,
        clue: "Nobody is steering any more. Look behind the biggest propellers in the sea.",
      },
      {
        id: "cannon",
        by: 5,
        clue: "Boom! Pirates lost it. Now it belongs to somebody with eight arms.",
      },
      {
        id: "cat",
        by: 3,
        clue: "A lucky cat fell off a ship that was being loaded. Follow the long arm that did it.",
      },
    ],
    canyon: { wind: 1.25, bumps: 0.6, rocks: 34, wave: 1 },
  },
  smokers: {
    id: "smokers",
    name: "Smoker Ridge",
    line: "The ground is hot, the chimneys smoke, and the geysers throw you sky high.",
    shape: (x, z, r) =>
      step(
        31 * smooth(20, 400, r) +
          20 * (fbm(x / 105 + 13, z / 105 + 4) - 0.42) * smooth(50, 160, r),
        9,
        0.42
      ) +
      1.4 * (noise(x / 15, z / 15) - 0.5) * smooth(20, 50, r),
    ice: flat,
    marks: [
      { id: "geyser", x: 120, z: 60, yaw: 0 },
      { id: "geyser", x: -110, z: -120, yaw: 0 },
      { id: "geyser", x: -60, z: 215, yaw: 0 },
      { id: "geyser", x: 185, z: -190, yaw: 0 },
      { id: "smokerstack", x: -200, z: 40, yaw: 0.4 },
      { id: "smokerstack", x: 60, z: -245, yaw: 1.7 },
      { id: "basaltgate", x: -230, z: 175, yaw: 0.9 },
      { id: "lavabridge", x: 30, z: 130, yaw: 2.9 },
      { id: "squid", x: -80, z: -290, yaw: 0.6 },
      { id: "deeppool", x: 235, z: 130, yaw: 3.5 },
    ],
    ramps: [
      [220, -45, 3.3],
      [85, -80, 3.8],
      [-60, 50, 2.6, true],
      [-165, -215, 0.5],
      [150, 230, 2.7],
      [-310, -60, 1.3, true],
      [-10, -160, 2.9, true],
    ],
    spouts: [
      [120, 60],
      [-110, -120],
      [-60, 215],
      [185, -190],
    ],
    pads: [
      [265, 85, 2.1],
      [-275, 90, -1.5],
      [-30, -215, 0.2],
    ],
    race: {
      laps: 2,
      gates: [
        [255, 85],
        [170, 175],
        [60, 195],
        [-60, 160],
        [-150, 120],
        [-140, 10],
        [-215, -90],
        [-150, -185],
        [-20, -200],
        [100, -150],
        [195, -105],
        [270, -30],
      ],
    },
    posts: {
      air: [185, 40],
      treasure: [262, -38],
      race: [270, 42],
      rescue: [195, 90],
      chase: [130, -40],
      wave: [300, -115],
    },
    lots: [
      { id: "basalt", n: 80, size: [1.2, 3.6], solid: 1.5 },
      { id: "slabrock", n: 44, size: [1.2, 3], solid: 1.7 },
      { id: "ember", n: 60, size: [0.8, 2.2] },
      { id: "sulphur", n: 60, size: [0.8, 1.8] },
      { id: "tubeworm", n: 54, size: [0.8, 1.7] },
    ],
    secrets: [
      {
        id: "obsidian",
        by: 4,
        clue: "Black glass, sharp as a joke. It was made in the fire under the tall chimneys.",
      },
      {
        id: "trident",
        by: 8,
        clue: "The king of the sea dropped his fork. It's as long as a squid is.",
      },
      {
        id: "boot",
        by: 7,
        clue: "Somebody crossed the hot bridge very fast. They were wearing two when they started.",
      },
      {
        id: "dragon",
        by: 6,
        clue: "A tiny stone beast sleeps by the gate that nobody built.",
      },
    ],
    canyon: { wind: 1.1, bumps: 1.1, rocks: 38, wave: 2 },
  },
  ice: {
    id: "ice",
    name: "Frozen Sea",
    line: "Half of it froze before it could get away. Mind the slippery bits!",
    shape: (x, z, r) => {
      const hills =
        25 * smooth(150, 400, r) +
        17 * (fbm(x / 95 + 31, z / 95 + 2) - 0.4) * smooth(170, 260, r);
      return 9 * smooth(20, 60, r) + hills;
    },
    ice: (x, z) => {
      const r = Math.hypot(x, z);
      const lake = smooth(200, 165, r);
      const ponds = smooth(0.6, 0.68, fbm(x / 70 + 9, z / 70 + 40));
      return Math.max(lake, ponds * smooth(300, 280, r));
    },
    marks: [
      { id: "icearch", x: -215, z: -95, yaw: 2.2 },
      { id: "frozenship", x: 85, z: 215, yaw: -1.9 },
      { id: "icesteps", x: 60, z: -225, yaw: 0.2 },
      { id: "snowman", x: -235, z: 150, yaw: 0.4 },
      { id: "whale", x: -60, z: -130, yaw: 0.8 },
      { id: "icesteps", x: -90, z: 265, yaw: -0.3 },
      { id: "deeppool", x: 232, z: 150, yaw: 3.7 },
    ],
    ramps: [
      [210, 20, 3.1],
      [120, -60, 3.6],
      [-85, 75, 0.7],
      [20, 110, 2.0, true],
      [-150, 210, -0.9],
      [170, -215, 2.6, true],
      [-300, 20, 1.2, true],
    ],
    spouts: [
      [-120, -30],
      [150, 120],
      [-20, -300],
    ],
    pads: [
      [262, -90, 4.0],
      [-160, 120, 1.9],
      [90, 40, 3.3],
    ],
    race: {
      laps: 2,
      gates: [
        [265, 65],
        [190, 85],
        [95, 120],
        [-10, 180],
        [-120, 170],
        [-190, 80],
        [-175, -25],
        [-235, -120],
        [-150, -195],
        [-20, -200],
        [95, -150],
        [190, -120],
        [270, -30],
      ],
    },
    posts: {
      race: [270, 42],
      treasure: [262, -38],
      hunt: [165, -40],
      rescue: [195, 120],
      chase: [120, 15],
      wave: [300, -115],
    },
    lots: [
      { id: "iceblock", n: 60, size: [1, 3.2], solid: 1.5 },
      { id: "icespike", n: 70, size: [0.9, 2.6], solid: 0.9 },
      { id: "snowdrift", n: 60, size: [1.4, 4] },
      { id: "rock", n: 24, size: [2, 6], solid: 0.85 },
      { id: "bone", n: 14, size: [0.9, 1.6] },
      { id: "starfish", n: 18, size: [0.7, 1.2] },
    ],
    secrets: [
      {
        id: "mammoth",
        by: 1,
        clue: "Somebody very old and very hairy lost it. A sailing ship got stuck beside it.",
      },
      {
        id: "snowglobe",
        by: 3,
        clue: "A little winter inside a big one. Ask the tall fellow with the cold nose.",
      },
      {
        id: "penguin",
        by: 4,
        clue: "He's knitted, he's lost, and he thinks the whale is his mum.",
      },
      {
        id: "crown",
        by: 0,
        clue: "The Snow Queen drove through the blue tunnel with the windows down.",
      },
    ],
    canyon: { wind: 0.95, bumps: 0.5, rocks: 30, wave: 3 },
  },
  trench: {
    id: "trench",
    name: "Midnight Trench",
    line: "The very bottom. No sun ever came here, but plenty of things glow.",
    shape: (x, z, r) => {
      const bend = r + 26 * (fbm(x / 130 + 3, z / 130 + 8) - 0.5);
      return (
        27 * smooth(25, 390, r) +
        9 * (fbm(x / 75 + 17, z / 75) - 0.4) * smooth(40, 130, r) -
        17 * smooth(158, 182, bend) * smooth(232, 208, bend)
      );
    },
    ice: flat,
    marks: [
      { id: "whaleribs", x: -115, z: -60, yaw: 0.5 },
      { id: "divingbell", x: 115, z: -120, yaw: 2.4 },
      { id: "jellygarden", x: -75, z: 125, yaw: 0 },
      { id: "anchorstone", x: 105, z: 130, yaw: -2.2 },
      { id: "angler", x: -270, z: 110, yaw: 0 },
      { id: "squid", x: -30, z: -290, yaw: 0.8 },
      { id: "jellygarden", x: -260, z: -180, yaw: 1 },
      { id: "submarine", x: 60, z: 290, yaw: 0.4 },
    ],
    ramps: [
      [245, 25, 3.05],
      [55, -45, 3.6],
      [-150, 60, 0.9, true],
      [10, 235, 2.8],
      [-240, -30, -0.4],
      [200, -240, 2.4, true],
      [-120, -245, 0.3],
    ],
    spouts: [
      [-10, 75],
      [-190, 190],
      [190, 60],
    ],
    pads: [
      [270, -85, 3.8],
      [-195, -120, 2.4],
      [-20, 190, 2.9],
    ],
    race: {
      laps: 2,
      gates: [
        [268, 65],
        [195, 140],
        [90, 190],
        [-35, 195],
        [-150, 140],
        [-195, 20],
        [-160, -85],
        [-65, -33],
        [35, -100],
        [60, -195],
        [175, -165],
        [262, -60],
      ],
    },
    posts: {
      hunt: [262, 38],
      treasure: [262, -38],
      race: [300, 78],
      chase: [150, -30],
      air: [150, 40],
      wave: [300, -115],
    },
    lots: [
      { id: "slabrock", n: 60, size: [1.2, 3.2], solid: 1.7 },
      { id: "glowshroom", n: 90, size: [0.8, 2.4] },
      { id: "glowkelp", n: 80, size: [0.7, 1.7] },
      { id: "bone", n: 34, size: [0.8, 1.8] },
      { id: "tubeworm", n: 40, size: [0.8, 1.7] },
      { id: "urchin", n: 24, size: [0.8, 1.4] },
    ],
    secrets: [
      {
        id: "lamp",
        by: 1,
        clue: "A diver put it down for one minute, by the bell with the bright windows.",
      },
      {
        id: "telephone",
        by: 2,
        clue: "Ring ring! It's for the jellyfish.",
      },
      {
        id: "ufo",
        by: 5,
        clue: "They came from another planet to see the squid, and forgot where they parked.",
      },
      {
        id: "skull",
        by: 0,
        clue: "Every pirate captain had a cat. This one liked very big bones.",
      },
    ],
    canyon: { wind: 1.3, bumps: 0.9, rocks: 40, wave: 4 },
  },
};
