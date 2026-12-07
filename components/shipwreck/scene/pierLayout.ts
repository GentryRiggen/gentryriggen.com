import type { ShipSpec } from "@/lib/shipwreck/ships/types";

/**
 * Pier 88 and Manhattan behind it (spec R3, R14), pure of three.js. She
 * lies bow in (her bow toward Manhattan) with the pier on her starboard
 * side and the slip, the fireboats and the river on her port side
 * [NYA]. The scene's +x is her bow (Manhattan's "east" up the cross
 * streets, `PIER88_HEADING_DEG`); +y (ship frame) her port side, uptown.
 *
 * The pier is placed from the ship on the stage (her stem and her beam),
 * so a crossover's ship lies along it as the Normandie did. Sizes are ours
 * (a ruling, README "The Normandie's night at Pier 88"): Pier 88 was one
 * of the long piers built in the 1930s for the big liners, about 1,100 ft
 * (335 m) long; its width and its shed's height are not sourced here.
 *
 * Manhattan: the blocks of Hell's Kitchen and Midtown from the pier head
 * (12th Avenue) about 3 km east, low near the river, taller toward Midtown,
 * and three landmarks of 1942 at their real places from W 48th St and
 * 12th Avenue (street grid 80 m a block, about 270 m an avenue; ours):
 * the RCA Building (259 m, Rockefeller Center, 49th–50th St off 6th Ave),
 * the Empire State Building (381 m to its tip, 34th St and 5th Ave) and
 * the Chrysler Building (319 m, 42nd St and Lexington Ave) [WP].
 */

/** Manhattan's grid runs about 29° east of true north: her bow, up the
 *  cross streets, points 119° true ("east" in Manhattan's words). */
export const PIER88_HEADING_DEG = 119;

/** The pier (ours, see above): length from the pier head, width, the deck
 *  over the water, the shed's eaves and ridge, the apron outside the shed,
 *  the gap from her side to the pier's edge (fenders). */
export const PIER = {
  lengthM: 335,
  widthM: 46,
  deckZ: 3,
  shedZ: 15,
  ridgeZ: 18,
  apronM: 5,
  gapM: 2.5,
  /** The pier head (bulkhead, 12th Avenue) this far past her stem. */
  headPastStemM: 28,
} as const;

/** The pier in the level frame (x along her, y + port, z up; m). */
export interface PierLayout {
  /** Outer (river) end and the pier head (bulkhead). */
  x0: number;
  x1: number;
  /** The pier's edge beside her (y < 0: her starboard side) and its far edge. */
  apronY: number;
  farY: number;
  /** The shed's near wall (inside the apron) and its far wall. */
  shedNearY: number;
  shedFarY: number;
  deckZ: number;
  shedZ: number;
  ridgeZ: number;
  /** Lamps along the apron (x), on posts. */
  lampXs: number[];
}

type PierShip = Pick<ShipSpec, "stations" | "beam">;

/** The pier beside her starboard side, placed from her stem and beam. */
export function pierLayout(spec: PierShip): PierLayout {
  const stem = Math.max(...spec.stations.map((s) => s.x));
  const x1 = stem + PIER.headPastStemM;
  const x0 = x1 - PIER.lengthM;
  const apronY = -(spec.beam / 2 + PIER.gapM);
  const farY = apronY - PIER.widthM;
  const lampXs: number[] = [];
  for (let x = x0 + 10; x < x1 - 4; x += 24) lampXs.push(x);
  return {
    x0,
    x1,
    apronY,
    farY,
    shedNearY: apronY - PIER.apronM,
    shedFarY: farY + 3,
    deckZ: PIER.deckZ,
    shedZ: PIER.shedZ,
    ridgeZ: PIER.ridgeZ,
    lampXs,
  };
}

/** The land east of the pier head (12th Avenue's street level, m). */
export const STREET_Z = 3;

/**
 * The camera's ground at Pier 88 in three.js axes (x, z → y): the shed's
 * roof, the pier's deck, the streets past the pier head, else the slip's
 * floor. Her scene's level frame is three.js's (x, −z) at the start.
 */
export function pierGround(
  p: PierLayout,
  seaDepthM: number
): (x: number, z: number) => number {
  return (x, z) => {
    const y = -z;
    if (x >= p.x1) return STREET_Z;
    if (x >= p.x0 && y <= p.apronY && y >= p.farY) {
      const inShed = y <= p.shedNearY && y >= p.shedFarY;
      return inShed ? p.ridgeZ : p.deckZ;
    }
    return -seaDepthM;
  };
}

// ---------------------------------------------------------------------------
// Manhattan.

/** One block of buildings (level frame): centre, size, height. */
export interface SkylineBlock {
  x: number;
  y: number;
  /** Along x and y (m). */
  w: number;
  d: number;
  h: number;
  /** 0..1, its windows' pattern. */
  seed: number;
}

/** How many blocks Manhattan has at the top tier (`FIRE_COUNTS.skyline`). */
export const SKYLINE_BLOCKS = 340;
/** How far east of the pier head the blocks reach (m). */
export const SKYLINE_DEPTH_M = 3000;
/** Avenues (x) and blocks (y) apart on the West Side (m; ours). */
const AVENUE_M = 270;
const STREET_M = 80;

function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * The landmarks (from the pier head on W 48th St: x east along the cross
 * streets, y uptown; tiers as stacked blocks, each its width and height).
 */
export const LANDMARKS: readonly {
  name: string;
  x: number;
  y: number;
  tiers: readonly [number, number][];
}[] = [
  // 30 Rockefeller Plaza: a tall slab, 259 m.
  {
    name: "rca",
    x: 1640,
    y: 150,
    tiers: [
      [60, 150],
      [40, 220],
      [28, 259],
    ],
  },
  // The Empire State: setbacks to 320 m, the mast to 381 m.
  {
    name: "empire-state",
    x: 1870,
    y: -1120,
    tiers: [
      [70, 90],
      [50, 260],
      [34, 320],
      [14, 350],
      [4, 381],
    ],
  },
  // The Chrysler: 319 m with its crown and spire.
  {
    name: "chrysler",
    x: 2500,
    y: -480,
    tiers: [
      [50, 120],
      [34, 240],
      [22, 280],
      [10, 305],
      [3, 319],
    ],
  },
];

/**
 * Manhattan's blocks east of the pier head at `x1` (level frame), the
 * landmarks' tiers first and then nearest and tallest first, so a lower
 * tier drawing the first `n` keeps the city's shape. Deterministic.
 */
export function skylineBlocks(x1: number): SkylineBlock[] {
  const out: SkylineBlock[] = [];
  for (const l of LANDMARKS) {
    for (const [w, top] of l.tiers) {
      out.push({
        x: x1 + l.x,
        y: l.y,
        w,
        d: w * 0.8,
        h: top,
        seed: hash(l.x, top),
      });
    }
  }
  const rest: (SkylineBlock & { rank: number })[] = [];
  const cols = Math.floor(SKYLINE_DEPTH_M / AVENUE_M);
  for (let c = 0; c < cols; c += 1) {
    for (let r = -24; r <= 24; r += 1) {
      const i = c * 100 + r;
      if (hash(i, 1) < 0.18) continue; // a gap: a lot, a park, a lower roof
      const ax = x1 + 40 + c * AVENUE_M + hash(i, 2) * (AVENUE_M - 120);
      const ay = r * STREET_M * 1.5 + (hash(i, 3) - 0.5) * 40;
      // Low by the river (warehouses, tenements), taller toward Midtown.
      const mid = Math.min(1, Math.max(0, (ax - x1 - 700) / 1300));
      const base = 14 + 18 * mid;
      const h =
        base +
        hash(i, 4) * (16 + 60 * mid) +
        (hash(i, 5) < 0.06 * mid ? 60 + hash(i, 6) * 90 : 0);
      const w = 50 + hash(i, 7) * 90;
      const d = 30 + hash(i, 8) * 70;
      const dist = Math.hypot(ax - x1, ay);
      rest.push({
        x: ax,
        y: ay,
        w,
        d,
        h,
        seed: hash(i, 9),
        rank: h / 40 - dist / 400,
      });
    }
  }
  rest.sort((a, b) => b.rank - a.rank);
  for (const b of rest) {
    if (out.length >= SKYLINE_BLOCKS) break;
    out.push({ x: b.x, y: b.y, w: b.w, d: b.d, h: b.h, seed: b.seed });
  }
  return out;
}
