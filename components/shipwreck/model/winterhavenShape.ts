import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  WINTERHAVEN_DECK_Z,
  WINTERHAVEN_STERN_X,
} from "@/lib/shipwreck/ships/winterhaven";
import {
  createHullSurface,
  type CounterRounding,
  type HullSurface,
} from "./hullSurface";
import type { V3 } from "./titanicRecipe";

/**
 * The $1 Yacht's shape over her hull: where her decks, saloon, flybridge and
 * platform are, for her recipe (`winterhavenRecipe.ts`) and for the scene's
 * people (`WINTERHAVEN_SPOTS`). By eye from her pictures; her builder and
 * plans are not known, so every size is ours.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at midships.
 */

/** Her flat main deck. */
const DECK = WINTERHAVEN_DECK_Z;
/** Her data's after end is closed; the model opens it here, flat. */
const TRANSOM_X = WINTERHAVEN_STERN_X + 0.02;

/** Her deck edge drawn rounder at the bow than her data's offsets [PH]. */
const BOW: CounterRounding = {
  fromX: 1.5,
  exponent: 1.85,
  zFrom: 1.9,
  zTo: 2.8,
  tip: 0.4,
  blend: 0.1,
};

/**
 * Her hull for drawing: her data's offsets, a rounder deck edge at the bow
 * (drawn only), and the after end left full breadth (`ShipRecipe.flatTransom`
 * closes it with a sharp-cornered plate).
 */
export function winterhavenHull(spec: ShipSpec): HullSurface {
  const base = createHullSurface(spec, undefined, BOW);
  const at = (x: number) => Math.max(x, TRANSOM_X);
  return {
    ...base,
    xMin: TRANSOM_X,
    section: (x) => base.section(at(x)),
    halfBreadth: (x, z) => (x < TRANSOM_X ? 0 : base.halfBreadth(x, z)),
    topHalfBreadth: (x) => base.topHalfBreadth(at(x)),
  };
}

/** Her after deck, lower than her flat deck, either side of the tongue. */
export const WELL = { fromX: TRANSOM_X, toX: -5.4, z: DECK - 0.32 } as const;

/** Her flat deck carried aft down the middle, over the stern. */
export const TONGUE = { halfWidth: 0.95, footY: 1.2, z: DECK + 0.05 } as const;

/**
 * Her platform over the stern, seen from above ((x, y), port first): wider
 * than the tongue it hangs from, a gap to the hull either side, and the
 * notch in its after edge a little to port.
 */
export const PLATFORM: readonly (readonly [number, number])[] = [
  [-8.45, 0.97],
  [-8.92, 1.1],
  [-9.0, 1.7],
  [-9.12, 2.02],
  [-9.32, 2.14],
  [-9.6, 2.06],
  [-9.86, 1.75],
  [-9.95, 1.35],
  [-9.97, 0.98],
  [-9.66, 0.72],
  [-9.62, 0.0],
  [-9.99, -0.08],
  [-9.98, -0.9],
  [-9.88, -1.65],
  [-9.64, -2.05],
  [-9.34, -2.16],
  [-9.12, -2.02],
  [-9.0, -1.6],
  [-8.92, -1.1],
  [-8.45, -0.97],
];
export const PLATFORM_THICK = 0.09;

/** Her saloon: its after wall, and how far its sides are out, foot and top. */
export const SALOON = {
  aftX: -1.2,
  topZ: 4.38,
  footY: 1.75,
  topY: 1.62,
  /** Its raked front, from the side to the middle: [foot x, top x, y]. */
  front: { side: [3.7, 2.75], mid: [4.55, 3.55], midY: 0.95, midTopY: 0.86 },
} as const;

/** Her flybridge's floor, its after end and its console. */
export const FLY = {
  floorZ: 4.46,
  aftX: -1.12,
  consoleX: 1.95,
  consoleZ: 5.16,
  /** Where her sides end and her rounded front begins. */
  shoulderX: 2,
  /** Her solid sides' top at her after end; they sweep up going forward. */
  endZ: 5.04,
  /** Her brow's foremost point, over the windscreen. */
  browX: 4.15,
  /** The way through her after end, off the middle. */
  gap: [-0.34, 0.36],
} as const;

/** Her steering wheel's middle and her oval sink's (the dive finds them). */
export const WHEEL: V3 = [1.78, 0.6, 5.2];
export const SINK: V3 = [0.5, -1.06, 5.02];

const FRONT_STEPS = 12;
const SIDE_STEPS = 8;

/**
 * A line round her flybridge from its after port corner, round the front to
 * its after starboard corner: straight sides at half-width `b`, then a full
 * curve `a` m long to the middle. `z` is its height at (share of the way
 * forward along the side, share of the way round the front).
 */
function flyLoop(
  b: number,
  a: number,
  z: (side: number, front: number) => number
): V3[] {
  const half: V3[] = [];
  for (let i = 0; i < SIDE_STEPS; i += 1) {
    const t = i / SIDE_STEPS;
    half.push([FLY.aftX + (FLY.shoulderX - FLY.aftX) * t, b, z(t, 0)]);
  }
  const n = 2 / 2.4;
  for (let i = 0; i <= FRONT_STEPS; i += 1) {
    const th = (i / FRONT_STEPS) * (Math.PI / 2);
    half.push([
      FLY.shoulderX + a * Math.pow(Math.sin(th), n),
      i === FRONT_STEPS ? 0 : b * Math.pow(Math.cos(th), n),
      z(1, i / FRONT_STEPS),
    ]);
  }
  const back = half.slice(0, -1).reverse();
  return [...half, ...back.map(([x, y, h]): V3 => [x, -y, h])];
}

/** The index in a loop where the front begins and ends. */
export const FLY_FRONT = [SIDE_STEPS, SIDE_STEPS + 2 * FRONT_STEPS] as const;

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Her flybridge's loops, from its foot up: the brow, two round its swell,
 *  its crest, and the crest's inner edge. */
export function flyLoops(): {
  foot: V3[];
  low: V3[];
  high: V3[];
  crest: V3[];
  inner: V3[];
} {
  const crestZ = (s: number) => FLY.endZ + 0.36 * smooth(s);
  const a = FLY.browX - FLY.shoulderX;
  return {
    foot: flyLoop(1.66, a, () => SALOON.topZ),
    low: flyLoop(1.65, a, (_, f) => SALOON.topZ + 0.09 - 0.02 * f),
    high: flyLoop(1.57, a * 0.72, (s, f) => {
      const top = crestZ(s);
      return SALOON.topZ + (top - SALOON.topZ) * (0.62 - 0.02 * f);
    }),
    crest: flyLoop(1.47, a * 0.36, (s, f) => crestZ(s) - 0.04 * f),
    inner: flyLoop(1.38, a * 0.31, (s, f) => crestZ(s) - 0.02 - 0.04 * f),
  };
}

/**
 * Where her people can stand, sit and hold on (the scene's): feet, ship
 * frame. `bow` is the high end as she goes down by the stern.
 */
export const WINTERHAVEN_SPOTS = {
  /** On her flat deck, from the tongue forward to the saloon. */
  deck: [
    [-2.4, 0.9, DECK],
    [-3.4, -0.7, DECK],
    [-4.6, 0.6, DECK],
    [-6.4, 0, TONGUE.z],
  ],
  /** On the platform over her stern. */
  platform: [
    [-9.3, 1.3, TONGUE.z],
    [-9.4, -1.2, TONGUE.z],
  ],
  /** At her flat deck's rails. */
  rails: [
    [-3.2, 1.95, DECK],
    [-4.8, 1.95, DECK],
    [-3.2, -1.95, DECK],
    [-4.8, -1.95, DECK],
  ],
  /** On her flybridge: at the wheel, by the sink, at the way down. */
  flybridge: [
    [1.42, 0.6, FLY.floorZ],
    [0.5, -0.45, FLY.floorZ],
    [-0.7, 0, FLY.floorZ],
  ],
  /** The top of the captain's seat, its back behind. */
  seat: [[1, 0.6, 5.01]],
  /** On her foredeck, the last part of her to go under. */
  bow: [
    [5.6, 0.9, 2.5],
    [6.2, -0.6, 2.52],
    [7.2, 0.1, 2.6],
  ],
} as const satisfies Record<string, readonly V3[]>;
