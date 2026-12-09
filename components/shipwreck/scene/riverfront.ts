import type { QualityTier } from "@/lib/shipwreck/playback";
import { pierGround, type PierLayout } from "./pierLayout";

/**
 * The Mississippi at New Orleans round the Thalia Street Wharf (spec R12),
 * pure of three.js: the downtown skyline's blocks behind the wharf, the
 * far (west) bank, the Crescent City Connection's twin cantilever truss
 * spans upstream, and the ground the camera keeps above. Level frame (x
 * along her, her bow upstream; y + port, toward the river and the west
 * bank; z up; m), placed from the wharf (`pierLayout(…, "thalia",
 * "starboard")`), so a crossover's ship lies at it as the American
 * Heritage did. Every size is ours (a ruling, README "The American
 * Heritage's afternoon"): a hint of the place, no building or bridge
 * drawn to its plans, no names or logos.
 *
 * - The river: about 600 m from the wharf's face to the west bank's
 *   water's edge (`WEST_BANK_Y`), the low far bank a levee 5 m over the
 *   water with a line of trees and low roofs behind it.
 * - Downtown: plain blocks behind the wharf, low (10–30 m) by the river,
 *   taller toward the business district downstream and inland (to about
 *   170 m), a long low hall right behind the wharf. Tallest and nearest
 *   first, so a lower tier drawing fewer keeps the skyline's shape.
 * - The bridge (`BRIDGE`): two cantilever through-truss spans side by
 *   side across the river about 400 m upstream of her (her photographs
 *   show it just upstream), a 480 m main span between two piers in the
 *   river, 240 m anchor arms over the banks, the deck 52 m over the water
 *   (its clearance), the trusses 30 m deep over the main piers and 12 m
 *   at mid-span, panels of 24 m; approaches falling to the ground inland.
 *   Each member one instanced box; the low tier leaves out the
 *   diagonals and the bracing.
 */

/** The west bank's water's edge (level y, m: about 600 m off). */
export const WEST_BANK_Y = 600;
/** The levee's crest over the water, and the land behind it (m). */
export const LEVEE_Z = 5;
export const WEST_LAND_Z = 2.5;

/** One block (level frame): its centre, size and height; `tone` 0..1. */
export interface RiverBlock {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  tone: number;
}

/** The counts per tier: downtown's blocks, the far bank's trees. */
export const RIVER_COUNTS: Record<
  QualityTier,
  { blocks: number; trees: number; bracing: boolean }
> = {
  high: { blocks: 240, trees: 260, bracing: true },
  medium: { blocks: 160, trees: 180, bracing: true },
  low: { blocks: 70, trees: 90, bracing: false },
};

function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** The business district's middle (level frame, from her): downstream
 *  and inland of the wharf (ours: about a kilometre north of it). */
const CBD = { x: -700, y: -950 } as const;

/**
 * Downtown's blocks behind the wharf (`p`, the land past `p.farY`), the
 * long hall first, then tallest and nearest first. Deterministic; at most
 * `RIVER_COUNTS.high.blocks`.
 */
export function riverSkyline(p: PierLayout): RiverBlock[] {
  const out: RiverBlock[] = [];
  const back = p.farY; // the land starts here (y < 0 on her starboard)
  const s = p.out; // −1: inland is −y
  // A long low hall behind the wharf, downstream of the bridge.
  const hallX0 = p.x0 + 40;
  const hallX1 = p.x1 - 150;
  out.push({
    x: (hallX0 + hallX1) / 2,
    y: back + s * 130,
    w: hallX1 - hallX0,
    d: 120,
    h: 12,
    tone: 0.7,
  });
  const rest: (RiverBlock & { rank: number })[] = [];
  for (let c = 0; c < 30; c += 1) {
    for (let r = 0; r < 22; r += 1) {
      const i = c * 100 + r;
      if (hash(i, 1) < 0.22) continue; // a lot, a square, a low roof
      const x = -2700 + c * 140 + (hash(i, 2) - 0.5) * 50;
      const inland = 230 + r * 110 + (hash(i, 3) - 0.5) * 40;
      const y = back + s * inland;
      // Clear of the long hall.
      if (x > hallX0 - 60 && x < hallX1 + 60 && inland < 260) continue;
      // Clear of the bridge's approach.
      if (Math.abs(x - BRIDGE.x) < BRIDGE.twinHalfM + 30 && inland < 900)
        continue;
      const toCbd = Math.hypot(x - CBD.x, y - CBD.y);
      const tall = Math.max(0, 1 - toCbd / 900);
      const h =
        10 +
        hash(i, 4) * 18 +
        tall * (30 + hash(i, 5) * 80) +
        (hash(i, 6) < 0.25 * tall ? 40 + hash(i, 7) * 50 : 0);
      const w = 30 + hash(i, 8) * 60;
      const d = 25 + hash(i, 9) * 55;
      const dist = Math.hypot(x, y);
      rest.push({
        x,
        y,
        w: h > 60 ? Math.min(w, 55) : w,
        d: h > 60 ? Math.min(d, 50) : d,
        h,
        tone: hash(i, 10),
        rank: h / 30 - dist / 700,
      });
    }
  }
  rest.sort((a, b) => b.rank - a.rank);
  for (const b of rest) {
    if (out.length >= RIVER_COUNTS.high.blocks) break;
    out.push({ x: b.x, y: b.y, w: b.w, d: b.d, h: b.h, tone: b.tone });
  }
  return out;
}

/** One tree (a box of foliage) on the west bank, level frame. */
export interface BankTree {
  x: number;
  y: number;
  w: number;
  h: number;
  tone: number;
}

/** The far bank's trees and low roofs behind its levee, nearest first. */
export function westBankTrees(): BankTree[] {
  const out: (BankTree & { rank: number })[] = [];
  for (let i = 0; i < RIVER_COUNTS.high.trees; i += 1) {
    const x = -2600 + (i / RIVER_COUNTS.high.trees) * 5200 + hash(i, 1) * 15;
    const y = WEST_BANK_Y + 75 + hash(i, 2) * 90;
    out.push({
      x,
      y,
      w: 14 + hash(i, 3) * 16,
      h: 7 + hash(i, 4) * 10,
      tone: hash(i, 5),
      rank: Math.abs(x) + hash(i, 6) * 400,
    });
  }
  out.sort((a, b) => a.rank - b.rank);
  return out.map(({ x, y, w, h, tone }) => ({ x, y, w, h, tone }));
}

// ---------------------------------------------------------------------------
// The bridge.

/** The twin spans (level frame; README). */
export const BRIDGE = {
  /** Her midships to the bridge's middle, upstream (m). */
  x: 400,
  /** The two decks' middles either side of it (m). */
  twinHalfM: 22,
  /** A deck's width and its trusses' planes either side of its middle. */
  deckM: 16,
  planeM: 9,
  /** The deck over the water. */
  deckZ: 52,
  /** Along the bridge (y): the east anchor end, the main piers, the west
   *  anchor end; the approaches' feet inland. */
  eastEnd: -200,
  pierE: 40,
  pierW: 520,
  westEnd: 760,
  eastFoot: -820,
  westFoot: 1320,
  /** Truss depth over the main piers, at mid-span and at the ends. */
  depthPier: 30,
  depthMid: 12,
  depthEnd: 10,
  panelM: 24,
} as const;

/** The truss's depth over its deck at y (m). */
export function trussDepth(y: number): number {
  const b = BRIDGE;
  const mid = (b.pierE + b.pierW) / 2;
  const lerp = (a: number, c: number, k: number) => a + (c - a) * k;
  if (y <= b.pierE)
    return lerp(
      b.depthEnd,
      b.depthPier,
      (y - b.eastEnd) / (b.pierE - b.eastEnd)
    );
  if (y >= b.pierW)
    return lerp(b.depthPier, b.depthEnd, (y - b.pierW) / (b.westEnd - b.pierW));
  const k = Math.abs(y - mid) / (mid - b.pierE);
  return lerp(b.depthMid, b.depthPier, k * k);
}

/** One member: a box from `a` to `b` (level frame), its cross-section
 *  `w` across and `h` up; `steel` false: concrete. */
export interface Member {
  a: [number, number, number];
  b: [number, number, number];
  w: number;
  h: number;
  steel: boolean;
}

/**
 * The bridge's members: piers, decks and approaches, then the trusses'
 * chords and verticals (`core`), then the diagonals and the bracing (the
 * tail the low tier leaves out). `floorZ` is the river bed under the
 * piers (level z, negative).
 */
export function bridgeMembers(floorZ: number): {
  members: Member[];
  core: number;
} {
  const b = BRIDGE;
  const m: Member[] = [];
  const tail: Member[] = [];
  const steel = (
    a: [number, number, number],
    c: [number, number, number],
    w: number,
    h: number
  ) => ({ a, b: c, w, h, steel: true });
  for (const side of [-1, 1]) {
    const cx = b.x + side * b.twinHalfM;
    // Main piers: a footing at the water, two columns, a cap beam.
    for (const py of [b.pierE, b.pierW]) {
      m.push({
        a: [cx, py - 9, floorZ],
        b: [cx, py + 9, floorZ],
        w: 26,
        h: (2 - floorZ) * 2,
        steel: false,
      });
      for (const dx of [-b.planeM, b.planeM])
        m.push({
          a: [cx + dx, py, 1],
          b: [cx + dx, py, b.deckZ - 2],
          w: 5,
          h: 5,
          steel: false,
        });
      m.push({
        a: [cx - b.planeM - 3, py, b.deckZ - 5],
        b: [cx + b.planeM + 3, py, b.deckZ - 5],
        w: 5,
        h: 4,
        steel: false,
      });
      m.push({
        a: [cx - b.planeM, py, 22],
        b: [cx + b.planeM, py, 22],
        w: 3,
        h: 3,
        steel: false,
      });
    }
    // The deck across the river.
    m.push({
      a: [cx, b.eastEnd, b.deckZ],
      b: [cx, b.westEnd, b.deckZ],
      w: b.deckM,
      h: 1.4,
      steel: false,
    });
    // The approaches, falling to the ground inland on bents.
    for (const [from, to] of [
      [b.eastEnd, b.eastFoot],
      [b.westEnd, b.westFoot],
    ] as const) {
      const n = Math.round(Math.abs(to - from) / 40);
      for (let k = 0; k < n; k += 1) {
        const y0 = from + ((to - from) * k) / n;
        const y1 = from + ((to - from) * (k + 1)) / n;
        const z0 = b.deckZ * (1 - k / n) + 3 * (k / n);
        const z1 = b.deckZ * (1 - (k + 1) / n) + 3 * ((k + 1) / n);
        m.push({
          a: [cx, y0, z0],
          b: [cx, y1, z1],
          w: b.deckM,
          h: 1.4,
          steel: false,
        });
        if (z1 > 6)
          m.push({
            a: [cx, y1, 2],
            b: [cx, y1, z1 - 0.7],
            w: 10,
            h: 2.2,
            steel: false,
          });
      }
    }
    // The trusses: a plane either side of the deck.
    const panels = Math.round((b.westEnd - b.eastEnd) / b.panelM);
    const yAt = (k: number) =>
      b.eastEnd + k * ((b.westEnd - b.eastEnd) / panels);
    for (const dx of [-b.planeM, b.planeM]) {
      const x = cx + dx;
      for (let k = 0; k < panels; k += 1) {
        const y0 = yAt(k);
        const y1 = yAt(k + 1);
        const t0 = b.deckZ + trussDepth(y0);
        const t1 = b.deckZ + trussDepth(y1);
        m.push(steel([x, y0, b.deckZ + 0.6], [x, y1, b.deckZ + 0.6], 0.9, 1.4));
        m.push(steel([x, y0, t0], [x, y1, t1], 1.0, 1.4));
        m.push(steel([x, y0, b.deckZ + 0.6], [x, y0, t0], 0.7, 0.7));
        // Diagonals lean toward the nearer pier (Warren-like: ours).
        const up = (y0 + y1) / 2 < (b.pierE + b.pierW) / 2 ? 1 : -1;
        tail.push(
          up > 0
            ? steel([x, y0, b.deckZ + 0.6], [x, y1, t1], 0.5, 0.5)
            : steel([x, y1, b.deckZ + 0.6], [x, y0, t0], 0.5, 0.5)
        );
      }
      const yEnd = yAt(panels);
      m.push(
        steel(
          [x, yEnd, b.deckZ + 0.6],
          [x, yEnd, b.deckZ + trussDepth(yEnd)],
          0.7,
          0.7
        )
      );
    }
    // The top bracing across the two planes, each panel point.
    for (let k = 1; k < panels; k += 1) {
      const y = yAt(k);
      const z = b.deckZ + trussDepth(y);
      tail.push(steel([cx - b.planeM, y, z], [cx + b.planeM, y, z], 0.4, 0.4));
    }
  }
  return { members: [...m, ...tail], core: m.length };
}

// ---------------------------------------------------------------------------
// The camera's ground.

/**
 * The camera's ground on the river (three.js x, z → y): the wharf, its
 * shed and the land behind it (`pierGround`), the west bank past its
 * water's edge, else the river bed.
 */
export function riverGround(
  p: PierLayout,
  seaDepthM: number
): (x: number, z: number) => number {
  const wharf = pierGround(p, seaDepthM);
  return (x, z) => {
    const y = -z;
    if (y >= WEST_BANK_Y + 40) return LEVEE_Z;
    if (y >= WEST_BANK_Y) return ((y - WEST_BANK_Y) / 40) * LEVEE_Z;
    return wharf(x, z);
  };
}
