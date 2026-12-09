import { WHARF_GAP_M, wharfFaceY } from "@/lib/shipwreck/moored";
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

/** Which wharf a ship lies at (`ShipSpec.moored.wharf`). */
export type WharfId = NonNullable<ShipSpec["moored"]>["wharf"];

/**
 * A wharf's sizes (m; each a ruling, ours). `finger`: a pier out from the
 * shore, the land past its head (Pier 88); `marginal`: a wharf along the
 * bank, the land behind it (the Thalia Street Wharf).
 */
export interface WharfSizes {
  kind: "finger" | "marginal";
  /** Along her (x). */
  lengthM: number;
  /** Out from her side: the deck from its edge to its far side (a finger
   *  pier's other edge; a marginal wharf's back, where the land starts). */
  widthM: number;
  /** The deck over the water, the shed's eaves and its ridge. */
  deckZ: number;
  shedZ: number;
  ridgeZ: number;
  /** The open apron between the wharf's edge and the shed. */
  apronM: number;
  /** From the shed's far wall to the deck's far side. */
  shedBackM: number;
  /** The gap from her side to the wharf's edge (fenders). */
  gapM: number;
  /** The wharf's end (a finger pier's head, a marginal wharf's upstream
   *  end) this far past her stem. */
  headPastStemM: number;
  /** The shed's ends this far in from the wharf's (x0 end, x1 end). */
  shedInsetM: readonly [number, number];
}

/** The pier (ours, see above): length from the pier head, width, the deck
 *  over the water, the shed's eaves and ridge, the apron outside the shed,
 *  the gap from her side to the pier's edge (fenders). */
export const PIER: WharfSizes = {
  kind: "finger",
  lengthM: 335,
  widthM: 46,
  deckZ: 3,
  shedZ: 15,
  ridgeZ: 18,
  apronM: 5,
  shedBackM: 3,
  gapM: WHARF_GAP_M.pier88,
  /** The pier head (bulkhead, 12th Avenue) this far past her stem. */
  headPastStemM: 28,
  shedInsetM: [6, 0],
};

/**
 * The Thalia Street Wharf (spec R3, R12; ours, a look at the right size:
 * README "The American Heritage's afternoon"): one stretch of the long
 * concrete wharf along New Orleans's riverfront, its apron on piles 3 m
 * over the low river (her photographs: the wharf's edge a couple of
 * metres over the water), fender piles along its face, a long low
 * terminal shed set back 14 m behind an open apron (where her passengers
 * walked off), the land behind it. 600 m of it, 260 m on past her stem
 * upstream; the shed 9 m to its eaves, 11.5 m to its ridge, 40 m deep.
 */
export const THALIA: WharfSizes = {
  kind: "marginal",
  lengthM: 600,
  widthM: 60,
  deckZ: 3,
  shedZ: 9,
  ridgeZ: 11.5,
  apronM: 14,
  shedBackM: 6,
  gapM: WHARF_GAP_M.thalia,
  headPastStemM: 260,
  shedInsetM: [60, 90],
};

/** Every wharf's sizes. */
export const WHARVES: Readonly<Record<WharfId, WharfSizes>> = {
  pier88: PIER,
  thalia: THALIA,
};

/** The pier in the level frame (x along her, y + port, z up; m). */
export interface PierLayout {
  kind: WharfSizes["kind"];
  /** Which way the wharf runs out from her (+1: to port, −1: starboard). */
  out: 1 | -1;
  /** Outer (river) end and the pier head (bulkhead); along a marginal
   *  wharf, its downstream and upstream ends. */
  x0: number;
  x1: number;
  /** The pier's edge beside her (y < 0: her starboard side) and its far edge. */
  apronY: number;
  farY: number;
  /** The shed's near wall (inside the apron) and its far wall. */
  shedNearY: number;
  shedFarY: number;
  /** The shed's ends (x). */
  shedX0: number;
  shedX1: number;
  deckZ: number;
  shedZ: number;
  ridgeZ: number;
  /** Lamps along the apron (x), on posts. */
  lampXs: number[];
}

type PierShip = Pick<ShipSpec, "stations" | "beam">;

/**
 * The wharf beside her, placed from her stem and beam: Pier 88 on her
 * starboard side (the Normandie's, the default), or `wharf` on `side`
 * (her `moored`), its edge where `wharfFaceY` puts it.
 */
export function pierLayout(
  spec: PierShip,
  wharf: WharfId = "pier88",
  side: "port" | "starboard" = "starboard"
): PierLayout {
  const w = WHARVES[wharf];
  const stem = Math.max(...spec.stations.map((s) => s.x));
  const x1 = stem + w.headPastStemM;
  const x0 = x1 - w.lengthM;
  const apronY = wharfFaceY({ beam: spec.beam, moored: { side, wharf } })!;
  const out: 1 | -1 = side === "port" ? 1 : -1;
  const farY = apronY + out * w.widthM;
  const lampXs: number[] = [];
  for (let x = x0 + 10; x < x1 - 4; x += 24) lampXs.push(x);
  return {
    kind: w.kind,
    out,
    x0,
    x1,
    apronY,
    farY,
    shedNearY: apronY + out * w.apronM,
    shedFarY: farY - out * w.shedBackM,
    shedX0: x0 + w.shedInsetM[0],
    shedX1: x1 - w.shedInsetM[1],
    deckZ: w.deckZ,
    shedZ: w.shedZ,
    ridgeZ: w.ridgeZ,
    lampXs,
  };
}

/** The pier for a ship at it (`spec.moored`); null when she is not moored. */
export function wharfLayoutOf(
  spec: PierShip & Pick<ShipSpec, "moored">
): PierLayout | null {
  const m = spec.moored;
  return m ? pierLayout(spec, m.wharf, m.side) : null;
}

/** The land east of the pier head (12th Avenue's street level, m). */
export const STREET_Z = 3;

/** Whether `v` lies between `a` and `b` (either order). */
function within(v: number, a: number, b: number): boolean {
  return v >= Math.min(a, b) && v <= Math.max(a, b);
}

/**
 * The camera's ground at a pier in three.js axes (x, z → y): the shed's
 * roof, the pier's deck, the land (past a finger pier's head; behind a
 * marginal wharf, all along the bank), else the slip's floor. Her
 * scene's level frame is three.js's (x, −z) at the start.
 */
export function pierGround(
  p: PierLayout,
  seaDepthM: number
): (x: number, z: number) => number {
  return (x, z) => {
    const y = -z;
    if (p.kind === "finger") {
      if (x >= p.x1) return STREET_Z;
      if (x >= p.x0 && within(y, p.apronY, p.farY)) {
        const inShed = within(y, p.shedNearY, p.shedFarY);
        return inShed ? p.ridgeZ : p.deckZ;
      }
      return -seaDepthM;
    }
    // Along the bank: the river on her side of the wharf's edge, the
    // wharf and the land beyond it.
    if (p.out * (y - p.apronY) < 0) return -seaDepthM;
    const inShed =
      x >= p.shedX0 && x <= p.shedX1 && within(y, p.shedNearY, p.shedFarY);
    return inShed ? p.ridgeZ : p.deckZ;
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
