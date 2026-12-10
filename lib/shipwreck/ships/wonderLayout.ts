import { AQUATHEATER, CENTRAL_PARK, WONDER_STERN_X } from "./wonder";

/**
 * Where the Wonder of the Seas's model puts the things you walk among: the
 * numbers `components/shipwreck/model/wonderRecipe.ts` draws her from and
 * `lib/shipwreck/walk/wonderDecks.ts` walks her by (lib cannot import
 * components, so they live here and the recipe imports them). Changing one
 * moves the model and the walk together; `walk/__tests__/wonderMap.test.ts`
 * checks the walk against what the recipe draws.
 *
 * Ship frame: metres, x forward, y to port. Decks are her game decks
 * (`WONDER_DECKS`, 18 to 1, `wonderDeckZ`). Central Park's lawn is deck 8
 * (the roof of deck 7's tier there); the Boardwalk's floor is deck 7's
 * top; the AquaTheater's pool stands on deck 5.
 */

type XYZ = [number, number, number];

/** The slot's half-width between the towers' balcony fronts (decks 8–15). */
export const WONDER_SLOT = CENTRAL_PARK.halfWidthM;
/** The balconies' depth (outer and inner). */
export const WONDER_BALCONY_DEPTH = 1.8;
/** The towers' inner walls (behind their inner balconies). */
export const WONDER_INNER = WONDER_SLOT + WONDER_BALCONY_DEPTH;
/** Her towers' after ends (decks 8–15). */
export const WONDER_AFT_END = -178;
/** Central Park's after end: the step down to the Boardwalk. */
export const WONDER_PARK_AFT = CENTRAL_PARK.fromX;
/** The slot's forward end: the wall at the end of Central Park. */
export const WONDER_SLOT_FWD = CENTRAL_PARK.toX;
/** The AquaTheater's forward end on deck 5 (the Boardwalk's after end over it). */
export const WONDER_AQUA_FWD = AQUATHEATER.toX + 5;
/** The stern's low wings either side of the AquaTheater (decks 5–7): each one's width in from her side. */
export const WONDER_WING = 4.5;

/** The boat recess (decks 5–6), aft to forward, and how far its wall is set in. */
export const WONDER_RECESS: [number, number] = [-124, 104];
export const WONDER_RECESS_INSET = 6.6;
/** Her lifeboats: the Oasis class's big ones (ours, by eye). */
export const WONDER_BOAT = { length: 14, beam: 4.6, depth: 2.6 };
/** Liferaft racks at each end of the boat rows: canisters from each x. */
export const WONDER_LIFERAFT_RACKS = {
  fromX: [WONDER_RECESS[1] - 4.5, WONDER_RECESS[0] + 1.5] as const,
  count: 3,
};

// ---------------------------------------------------------------------------
// Central Park (deck 8): a path down the middle between hedges, two rows of
// trees either side.

/** The path down the park's middle: its width (it runs the park's length less a metre). */
export const WONDER_PARK_PATH_W = 2.6;
/** One hedge beside the path: its middle (x, |y|) and size. */
export interface WonderHedge {
  x: number;
  y: number;
  size: [number, number, number];
}
/** The hedges, one each side every 11 m from x −36 (`lod: 2`, high only). */
export function wonderHedges(): WonderHedge[] {
  const out: WonderHedge[] = [];
  for (let x = -36; x <= WONDER_SLOT_FWD - 5; x += 11)
    out.push({ x: x + 4, y: 2.1, size: [8, 0.8, 0.9] });
  return out;
}
/**
 * One tree: where it stands, whether it is in an outer row (taller), and
 * its number (the recipe's hash seed: every place counts, kept or not).
 */
export interface WonderTree {
  x: number;
  y: number;
  outer: boolean;
  n: number;
}
/** The trees' trunk (square, m). */
export const WONDER_TRUNK = 0.5;
/**
 * The park's trees: every 5.5 m from x −37, outer rows at |y| 6, inner
 * rows at |y| 3.9 staggered half a step forward; none within 3 m of the
 * park's forward wall.
 */
export function wonderTrees(): WonderTree[] {
  const out: WonderTree[] = [];
  let n = 0;
  for (let x = -37; x <= WONDER_SLOT_FWD - 3; x += 5.5)
    for (const y of [-6, -3.9, 3.9, 6]) {
      n += 1;
      const outer = Math.abs(y) > 5;
      const tx = outer ? x : x + 2.75;
      if (tx > WONDER_SLOT_FWD - 3) continue;
      out.push({ x: tx, y, outer, n });
    }
  return out;
}

// ---------------------------------------------------------------------------
// The Boardwalk (deck 7's top, from the AquaTheater to Central Park).

/** The carousel: its middle and its round base's size (a square in plan). */
export const WONDER_CAROUSEL = { x: -105, base: 7 };
/** The stalls down the Boardwalk, alternating port and starboard. */
export const WONDER_STALLS = {
  xs: [-140, -128, -90, -76, -62, -50] as const,
  /** Their middles' |y| (in from the shop fronts). */
  y: WONDER_SLOT - 1.6,
  size: [4, 2.4, 2.6] as const,
};
/** A stall's side: port (+1) for the even ones. */
export const wonderStallSide = (i: number): 1 | -1 => (i % 2 === 0 ? 1 : -1);
/** The arch over the Boardwalk's forward end, at the steps up to Central Park: its x, its legs' |y| and size. */
export const WONDER_ARCH_AT = {
  x: -43,
  legY: WONDER_SLOT - 0.6,
  leg: 0.9,
};

/**
 * The Ultimate Abyss's tubes (two, `k` 0 to port and 1 to starboard): from
 * its head on the towers' crossing, three turns down the slot to the
 * Boardwalk, and a short run-out along it. `towerTop` and `walkZ` are deck
 * 16's and deck 7's heights; `headX` the head's middle.
 */
export const WONDER_ABYSS = { r: 0.9, turns: 3, coil: 3.2, n: 96 };
export function wonderAbyssPoints(
  k: number,
  headX: number,
  towerTop: number,
  walkZ: number
): XYZ[] {
  const yc = k === 0 ? 4.2 : -4.2;
  const phase = k * Math.PI;
  const topZ = towerTop + 1.2;
  const footZ = walkZ + 0.8;
  const { n, turns, coil } = WONDER_ABYSS;
  const points: XYZ[] = [[headX + 1.5, yc * 0.5, towerTop + 2.4]];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const a = phase + t * turns * Math.PI * 2;
    points.push([
      -166 + 30 * t + coil * Math.cos(a),
      yc + coil * Math.sin(a),
      topZ - (topZ - footZ) * t,
    ]);
  }
  const last = points[points.length - 1];
  points.push([last[0] + 5, yc, walkZ + 0.6]);
  return points;
}

// ---------------------------------------------------------------------------
// The AquaTheater (deck 5, at her stern, under its lifted glass roof).

/** Her stern (the hull's after end). */
const STERN = WONDER_STERN_X;
/**
 * The deep pool at the very stern: its half-width, after and forward ends
 * (its white surround `rim` wider each way, as tall as `rimH`).
 */
export const WONDER_AQUA_POOL_AT = {
  half: 7,
  aft: STERN + 2.2,
  fwd: -175.5,
  rim: 0.6,
  rimH: 0.6,
};
/**
 * The two high-diving towers beside the pool (18 m to port, 10 m to
 * starboard): x, |y|, their four legs ±`legOff` from the middle, each
 * `leg` square, and their platforms' size.
 */
export const WONDER_DIVE_AT = {
  x: STERN + 3.6,
  y: WONDER_AQUA_POOL_AT.half + 2.4,
  legOff: 1,
  leg: 0.3,
  platform: 2.8,
  heights: [
    [1, 18],
    [-1, 10],
  ] as const,
};
/**
 * The seats: `rows` rows stepping up forward from the pool to the
 * Boardwalk's deck (deck 5 to deck 7), `width` across, facing aft.
 */
export const WONDER_SEATS_AT = {
  rows: 10,
  width: 22,
  aft: WONDER_AQUA_POOL_AT.fwd + 1.5,
  fwd: WONDER_AQUA_FWD - 0.2,
};
/** The posts holding the AquaTheater's glass roof up: at these angles (degrees) each side round its plan, 0.3 m in, each `size` square. */
export const WONDER_ROOF_POSTS = {
  anglesDeg: [50, 90, 130] as const,
  grow: -0.3,
  size: 0.6,
};
