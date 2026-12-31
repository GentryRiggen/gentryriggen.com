import type { LandmarkId, PropId } from "../landmarks";
import type { EARNED_CARS } from "../looks";
import { fbm, noise, smooth } from "../math";

/**
 * The five places far out, in a second ring round the first (regions.ts):
 * nothing to do there but drive, and one very good car lies about each of
 * them in five pieces (pieces.ts). `far` is out from the middle of the whole
 * sea bed and `side` along the ring, from the place's own middle.
 */
export const FAR_IDS = [
  "airport",
  "city",
  "bones",
  "castle",
  "canyon",
] as const;
export type FarId = (typeof FAR_IDS)[number];
export type EarnedId = (typeof EARNED_CARS)[number];

type Spot = readonly [far: number, side: number, yaw: number];
export interface FarPlace {
  name: string;
  car: EarnedId;
  /** How the ground lies, `far` and `side` of its middle. */
  shape: (far: number, side: number) => number;
  marks: readonly (readonly [LandmarkId, ...Spot])[];
  /** What lies about in its gardens, as in seas.ts. */
  lots: readonly {
    id: PropId;
    n: number;
    size: readonly [number, number];
    solid?: number;
  }[];
  /** Very big ramps: long, wide, high. */
  megas: readonly (readonly [...Spot, number, number, number])[];
  /** Boost pads, and rows of one thing, end to end. */
  pads: readonly Spot[];
  rows?: readonly {
    id: PropId;
    from: readonly [number, number];
    to: readonly [number, number];
    n: number;
  }[];
  /** Loops in a row. */
  loops?: { at: Spot; sizes: readonly number[] };
  cannon?: Spot;
}

/** The runway: straight along the ring, on this side of the airfield. */
const RUNWAY = { far: 100, from: -330, to: 250 } as const;
/** The gorge in the canyon: along the ring too. */
export const GORGE = { far: 95, wide: 30, deep: 34, long: 330 } as const;

const HALF_TURN = Math.PI / 2;
export const FAR: Readonly<Record<FarId, FarPlace>> = {
  airport: {
    name: "The Lost Airfield",
    car: "jumpjet",
    shape: (far, side) =>
      16 +
      9 *
        (fbm(far / 130 + 5, side / 130) - 0.45) *
        smooth(330, 450, Math.abs(side)),
    marks: [
      ["jumbojet", 5, 20, 0.5],
      ["controltower", 0, -170, 0],
      ["hangar", 15, 210, HALF_TURN],
      ["seaplane", -40, -330, 0.9],
    ],
    lots: [
      { id: "suitcase", n: 46, size: [0.9, 1.5], solid: 1.2 },
      { id: "barrel", n: 20, size: [0.9, 1.3], solid: 1.1 },
      { id: "starfish", n: 40, size: [0.8, 1.6] },
      { id: "shells", n: 40, size: [0.8, 1.6] },
    ],
    // Flat out down the runway, and off the end of it.
    megas: [[RUNWAY.far, 235, HALF_TURN, 60, 24, 28]],
    pads: [
      [RUNWAY.far, -250, HALF_TURN],
      [RUNWAY.far, -110, HALF_TURN],
      [RUNWAY.far, 30, HALF_TURN],
      [RUNWAY.far, 130, HALF_TURN],
    ],
    rows: [-17, 17].map((off) => ({
      id: "runwaylight" as const,
      from: [RUNWAY.far + off, RUNWAY.from] as const,
      to: [RUNWAY.far + off, 180] as const,
      n: 18,
    })),
  },
  city: {
    name: "The Sunken City",
    car: "chariot",
    // Broad terraces, one above another.
    shape: (far, side) => {
      const h = 40 * (fbm(far / 210 + 21, side / 210 + 3) - 0.25);
      const s = h / 11;
      const i = Math.floor(s);
      return 6 + 11 * (i + smooth(0.55, 1, s - i));
    },
    marks: [
      ["colossus", 40, 0, Math.PI],
      ["citygate", -80, 130, 0.4],
      ["arena", 45, -230, 0],
      ["aqueduct", 60, 250, HALF_TURN],
    ],
    lots: [
      { id: "urn", n: 46, size: [0.9, 1.7], solid: 1.1 },
      { id: "columnbit", n: 34, size: [0.9, 1.5], solid: 1.4 },
      { id: "fancoral", n: 40, size: [0.8, 1.7] },
      { id: "kelp", n: 40, size: [0.8, 1.5] },
    ],
    megas: [[100, -90, -HALF_TURN, 50, 20, 22]],
    pads: [[-90, 0, 0]],
    cannon: [-60, -330, 1.2],
  },
  bones: {
    name: "Dinosaur Valley",
    car: "boneshaker",
    shape: (far, side) =>
      8 +
      34 *
        smooth(0.42, 0.72, fbm(far / 170 + 40, side / 170 + 12)) *
        smooth(60, 200, Math.hypot(far, side)) +
      2 * (noise(far / 28, side / 28) - 0.5),
    marks: [
      ["trexbones", 15, 0, Math.PI],
      ["longneckbones", 50, -230, 0.6],
      ["dinoskull", -50, 180, 2.6],
      ["dinonest", 90, 290, 0],
    ],
    lots: [
      { id: "dinoegg", n: 34, size: [0.9, 1.7], solid: 1.1 },
      { id: "bone", n: 40, size: [0.9, 1.8] },
      { id: "fern", n: 90, size: [0.8, 1.8] },
      { id: "rock", n: 26, size: [0.8, 1.6], solid: 1.3 },
    ],
    megas: [[110, 100, 0.8, 50, 20, 22]],
    pads: [[-20, 90, -0.6]],
    loops: { at: [-95, -80, -HALF_TURN], sizes: [22, 26] },
  },
  castle: {
    name: "Sandcastle Shore",
    car: "kingcrab",
    shape: (far, side) =>
      10 +
      15 *
        fbm(far / 90 + 60, side / 90 + 8) *
        smooth(70, 190, Math.hypot(far, side)),
    marks: [
      ["sandcastle", 40, 0, Math.PI],
      ["giantbucket", -45, 190, 1.1],
      ["giantspade", 60, -210, 2.4],
      ["deckchair", 70, 310, -0.6],
    ],
    lots: [
      { id: "sandpie", n: 52, size: [0.9, 1.8], solid: 1.3 },
      { id: "giantshell", n: 34, size: [0.8, 1.8] },
      { id: "starfish", n: 60, size: [0.9, 2.2] },
      { id: "shells", n: 50, size: [0.9, 2] },
    ],
    megas: [[110, -90, 1.9, 50, 20, 22]],
    pads: [[-90, 0, 0]],
    cannon: [-50, -330, 0.6],
  },
  canyon: {
    name: "Red Canyon",
    car: "nugget",
    shape: (far, side) => {
      const wind = 26 * (fbm(side / 150 + 9, 4.5) - 0.5);
      const off = Math.abs(far - GORGE.far - wind);
      return (
        30 +
        20 *
          smooth(0.46, 0.62, fbm(far / 160 + 80, side / 160 + 5)) *
          // Level where the road comes in.
          smooth(40, 120, Math.abs(far)) *
          smooth(50, 140, Math.abs(side)) -
        GORGE.deep *
          smooth(GORGE.wide + 24, GORGE.wide - 8, off) *
          smooth(GORGE.long, GORGE.long - 130, Math.abs(side))
      );
    },
    marks: [
      ["rockarch", -20, 30, 0.2],
      ["mesa", -30, -200, 0.7],
      ["hoodoos", -40, 210, 0],
      ["goldmine", -10, 350, -1.2],
    ],
    lots: [
      { id: "redrock", n: 52, size: [0.8, 1.7], solid: 1.4 },
      { id: "cactus", n: 60, size: [0.9, 1.7] },
      { id: "crate", n: 18, size: [0.9, 1.4], solid: 1.3 },
    ],
    // Right over the gorge.
    megas: [[28, -80, 0, 50, 22, 22]],
    pads: [[-30, -80, 0]],
    loops: { at: [-90, -330, HALF_TURN], sizes: [24] },
  },
};
