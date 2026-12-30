import { ShapeUtils, Vector2, type BufferGeometry } from "three";
import { TEAR_AMPLITUDE, isInPart, tearX, type ShipPart } from "./breakCut";
import { domeNormal, domePlan } from "./cruiseKit";
import {
  GeoBuffer,
  add,
  basis,
  box,
  cross,
  cylinder,
  dome,
  dot,
  norm,
  polygon,
  quad,
  rgb,
  scale,
  sub,
  tube,
  type RGB,
} from "./geoBuffer";
import { HULL_FRACTIONS } from "./hullSurface";
import type {
  Block,
  FretBay,
  FretPost,
  GantryRecipe,
  House,
  LightSpot,
  MastRecipe,
  MastShapes,
  Placement,
  Prism,
  RigPart,
  Sail,
  ShipRecipe,
  Skin,
  Solid,
  V3,
  Wire,
} from "./titanicRecipe";

/**
 * Turns the recipe into geometry: one merged triangle list per material
 * (hull, paint, deck, bronze, decal), instance lists (lights and small
 * fittings) and line lists (rails and rigging). Built for the whole ship, or
 * for the bow or stern half once she breaks at `breakX`: every long surface
 * runs in columns about a metre apart and the column at the break follows
 * the jagged tear (`breakCut.ts`), so any `breakX` works.
 */

export type ModelQuality = "high" | "medium" | "low";

export interface QualitySettings {
  /** Spacing of the long surfaces' columns, m. */
  colStep: number;
  /** Each step between the hull's offset levels is split this many times. */
  hullSub: number;
  funnelSeg: number;
  cylSeg: number;
  /** Benches, bollards and railing posts. */
  smallFittings: boolean;
  vents: boolean;
  rails: boolean;
  rigging: boolean;
  /** The plating's rivet and seam normal map. */
  rivets: boolean;
  /**
   * A riverboat's gingerbread (`ShipRecipe.fretwork`): "full" brackets
   * and balusters, "simple" fewer, "sparse" fewer and every other post.
   */
  fretwork: "full" | "simple" | "sparse";
  /**
   * Which recipe details are drawn (`BoxPart.lod`, a slide's `lod`): 0
   * those without a level, 1 also medium's, 2 everything.
   */
  detail: 0 | 1 | 2;
}

export const QUALITY: Record<ModelQuality, QualitySettings> = {
  high: {
    colStep: 1.2,
    hullSub: 3,
    funnelSeg: 40,
    cylSeg: 12,
    smallFittings: true,
    vents: true,
    rails: true,
    rigging: true,
    rivets: true,
    fretwork: "full",
    detail: 2,
  },
  medium: {
    colStep: 1.8,
    hullSub: 2,
    funnelSeg: 28,
    cylSeg: 8,
    smallFittings: false,
    vents: true,
    rails: false,
    rigging: false,
    rivets: false,
    fretwork: "simple",
    detail: 1,
  },
  low: {
    colStep: 2.8,
    hullSub: 1,
    funnelSeg: 18,
    cylSeg: 6,
    smallFittings: false,
    vents: false,
    rails: false,
    rigging: false,
    rivets: false,
    fretwork: "sparse",
    detail: 0,
  },
};

/** Paint and materials (sRGB). */
export const COLORS = {
  white: 0xe8e4d8,
  roof: 0xb4b2aa,
  skylight: 0x7d8c92,
  glass: 0x6c8089,
  black: 0x18191c,
  buff: 0xbb7f3a,
  mast: 0x8f5f38,
  wood: 0x6f4a2c,
  dark: 0x1f1f22,
  interior: 0x0c0a09,
  ledge: 0x14120f,
  tarp: 0x4c5249,
  pine: 0xd2bd96,
  pitchPine: 0xbfa274,
  rail: 0xe0ddd3,
  rig: 0x56524c,
  brass: 0xb38f4f,
  /** A wall inside a promenade, out of the sun. */
  shade: 0xd4d0c5,
  /** Dirt and water stains on worn fibreglass (`Skin.grime`). */
  grime: 0x6f6a58,
} as const;

/** Plate tile: two 30 ft plates by two 6 ft strakes. */
export const PLATE_TILE_X = 2 * 30 * 0.3048;
export const PLATE_TILE_Y = 2 * 6 * 0.3048;
/** Plank tile size, m (deck uv is metres over this). */
export const PLANK_TILE = 4.096;

export interface LineList {
  /** three.js positions and linear colours, two vertices per segment. */
  pos: number[];
  col: number[];
}

export interface ShipPartData {
  part: ShipPart;
  hull: GeoBuffer;
  paint: GeoBuffer;
  deck: GeoBuffer;
  bronze: GeoBuffer;
  decal: GeoBuffer;
  /** Walls in dazzle paint (the Carpathia's; empty for the others). */
  dazzle: GeoBuffer;
  /**
   * Painted parts only some liveries carry (`ShipRecipe.variantBoxes`, the
   * Carpathia's 1918 stern gun; empty for the others).
   */
  variant: GeoBuffer;
  /**
   * Blocks hidden while walking on her (`Block.walkHidden`: the
   * Concordia's pool-glass block, where the room kit draws her pool hall;
   * empty for the others): the mesh "walk-hidden".
   */
  walkHidden: GeoBuffer;
  /**
   * Wooden houses (`House.wood`: the Olympic class's wheelhouse), not
   * drawn while diving a wreck whose wood is gone (`DiveSite.woodGone`):
   * folded onto the end of the paint list (`wood`) and the dazzle list
   * (`woodDazzle`, a dazzled house's walls), the meshes'
   * `userData.woodFrom`.
   */
  wood: GeoBuffer;
  woodDazzle: GeoBuffer;
  /**
   * The windows (and portholes) in her wooden houses' walls: drawn after
   * the others in the windows mesh, so a dive where her wood is gone stops
   * its instance count before them (`userData.woodInstances`).
   */
  woodLights: LightSpot[];
  portholes: LightSpot[];
  windows: LightSpot[];
  vents: Placement[];
  /** Drum ventilators (the Lusitania's). */
  drums: Placement[];
  benches: Placement[];
  bollards: Placement[];
  /** Railing posts' feet. */
  posts: V3[];
  /** A riverboat's gingerbread posts and balustrade bays (`fretwork`). */
  fretPosts: FretPost[];
  fretBays: FretBay[];
  lines: LineList;
  /** Indices of the funnels and boats that ride on this part. */
  funnels: number[];
  boats: number[];
  /**
   * Indices of the masts built apart (`buildShipPart`'s `apartMasts`) that
   * stand on this part, and their wires (stays, shrouds, the aerial): drawn
   * after `lines` in the same line mesh, so the scene can hide them.
   */
  masts: number[];
  mastLines: LineList;
  /**
   * The recipe's rig parts (`ShipRecipe.rig`) that stand on this part and
   * are not `fixed`: drawn into `paint` and `lines` like every other spar
   * (no draws of their own), each over a run of their vertices that the
   * model moves on the CPU when the scene moves the part (`RigRange`).
   */
  rig: RigRange[];
}

/**
 * Where a movable rig part lies in its part's merged lists: its index in
 * `ShipRecipe.rig`, its vertices `[from, to)` in `paint` and its wires'
 * vertices `[lineFrom, lineTo)` in `lines`.
 */
export interface RigRange {
  index: number;
  from: number;
  to: number;
  lineFrom: number;
  lineTo: number;
}

interface Column {
  p: V3[];
  color?: RGB[];
  uv?: [number, number][];
  uv1?: [number, number][];
  extra?: number[];
}

interface Ctx {
  r: ShipRecipe;
  part: ShipPart;
  breakX: number | null;
  q: QualitySettings;
  cols: number[];
  d: ShipPartData;
  /** Masts built apart (their own mesh), by id. */
  apart: readonly MastRecipe["id"][];
}

/** The long surfaces' column positions: even, and denser at the ends. */
export function columnStations(r: ShipRecipe, step: number): number[] {
  const out: number[] = [];
  const { xMin, xMax } = r.hull;
  const fine = 16;
  let x = xMin;
  while (x < xMax) {
    out.push(x);
    const nearEnd = x < xMin + fine || x > xMax - fine;
    x += nearEnd ? step / 3 : step;
  }
  out.push(xMax);
  return out;
}

/** Whether ship-frame `p` lies on house `h` (its walls or roof, 0.1 m slack). */
function onHouse(h: House, p: V3): boolean {
  const slack = 0.1;
  return (
    p[0] >= h.x0 - slack &&
    p[0] <= h.x1 + slack &&
    p[1] >= h.y0 - slack &&
    p[1] <= h.y1 + slack &&
    p[2] >= Math.min(h.z0, h.z1) - slack &&
    p[2] <= Math.max(h.z0, h.z1) + h.h + slack
  );
}

/** Whether `p` is drawn in this part. */
function inPart(ctx: Ctx, p: V3): boolean {
  return isInPart(ctx.part, ctx.breakX, p[0], p[1], p[2]);
}

type CutEnd = "lo" | "hi" | null;

/**
 * The columns of a surface from x0 to x1 in this part, NaN marking the
 * column on the tear. Null when the surface is wholly in the other half.
 */
function columns(
  ctx: Ctx,
  x0: number,
  x1: number
): { xs: number[]; cut: CutEnd } | null {
  const inner = ctx.cols.filter((x) => x > x0 + 0.05 && x < x1 - 0.05);
  const all = [x0, ...inner, x1];
  const b = ctx.breakX;
  if (ctx.part === "whole" || b === null) return { xs: all, cut: null };
  const A = TEAR_AMPLITUDE;
  if (ctx.part === "bow") {
    if (x1 <= b - A) return null;
    if (x0 >= b + A) return { xs: all, cut: null };
    const rest = all.filter((x) => x > b + A);
    if (rest.length === 0) rest.push(x1);
    return { xs: [NaN, ...rest], cut: "lo" };
  }
  if (x0 >= b + A) return null;
  if (x1 <= b - A) return { xs: all, cut: null };
  const rest = all.filter((x) => x < b - A);
  if (rest.length === 0) rest.push(x0);
  return { xs: [...rest, NaN], cut: "hi" };
}

/** The column on the tear: each row at its own tear x. */
function cutColumn(
  ctx: Ctx,
  x0: number,
  x1: number,
  column: (x: number) => Column
): Column {
  const b = Math.min(x1, Math.max(x0, ctx.breakX ?? 0));
  const base = column(b);
  const out: Column = { p: [] };
  if (base.color) out.color = [];
  if (base.uv) out.uv = [];
  if (base.uv1) out.uv1 = [];
  if (base.extra) out.extra = [];
  const memo = new Map<number, Column>();
  base.p.forEach((p, i) => {
    const t = Math.min(x1, Math.max(x0, tearX(ctx.breakX ?? 0, p[1], p[2])));
    let c = memo.get(t);
    if (!c) {
      c = column(t);
      memo.set(t, c);
    }
    out.p.push(c.p[i]);
    out.color?.push(c.color![i]);
    out.uv?.push(c.uv![i]);
    out.uv1?.push(c.uv1![i]);
    out.extra?.push(c.extra![i]);
  });
  return out;
}

interface GridResult {
  cut: CutEnd;
  /** The tear column's points, when cut. */
  cutPts: V3[] | null;
  first: V3[];
  last: V3[];
}

/**
 * A surface swept along x: `column(x)` gives its rows at x. Faces point
 * along (row direction) × (+x): rows climbing a port wall face to port.
 */
function grid(
  ctx: Ctx,
  buf: GeoBuffer,
  x0: number,
  x1: number,
  column: (x: number) => Column,
  /** Cells whose middle passes `test` go to `buf` instead (their own vertices). */
  route?: { test: (c: V3) => boolean; buf: GeoBuffer }
): GridResult | null {
  const cols = columns(ctx, x0, x1);
  if (!cols) return null;
  const data = cols.xs.map((x) =>
    Number.isNaN(x) ? cutColumn(ctx, x0, x1, column) : column(x)
  );
  const rows = data[0].p.length;
  const ids: number[][] = data.map((c) =>
    c.p.map((p, i) =>
      buf.vertex(p, c.color?.[i], c.uv?.[i], c.uv1?.[i], c.extra?.[i])
    )
  );
  for (let j = 0; j < data.length - 1; j += 1)
    for (let i = 0; i < rows - 1; i += 1) {
      if (route) {
        const q: [number, number][] = [
          [j, i],
          [j + 1, i],
          [j + 1, i + 1],
          [j, i + 1],
        ];
        const mid: V3 = [0, 0, 0];
        for (const [cj, ci] of q)
          for (let k = 0; k < 3; k += 1) mid[k] += data[cj].p[ci][k] / 4;
        if (route.test(mid)) {
          const [ra, rb, rc, rd] = q.map(([cj, ci]) => {
            const col = data[cj];
            return route.buf.vertex(
              col.p[ci],
              col.color?.[ci],
              col.uv?.[ci],
              col.uv1?.[ci],
              col.extra?.[ci]
            );
          });
          route.buf.tri(ra, rd, rc);
          route.buf.tri(ra, rc, rb);
          continue;
        }
      }
      const a = ids[j][i];
      const b = ids[j + 1][i];
      const c = ids[j + 1][i + 1];
      const d = ids[j][i + 1];
      buf.tri(a, d, c);
      buf.tri(a, c, b);
    }
  const cutIndex =
    cols.cut === "lo" ? 0 : cols.cut === "hi" ? data.length - 1 : -1;
  return {
    cut: cols.cut,
    cutPts: cutIndex >= 0 ? data[cutIndex].p : null,
    first: data[0].p,
    last: data[data.length - 1].p,
  };
}

/** The normal a cap on the tear should face (out of this half). */
function capFacing(ctx: Ctx): V3 {
  return ctx.part === "bow" ? [-1, 0, 0] : [1, 0, 0];
}

function repeat<T>(v: T, n: number): T[] {
  return Array.from({ length: n }, () => v);
}

// ---------------------------------------------------------------------------
// The hull.

function hullUs(sub: number): number[] {
  const us: number[] = [];
  for (let j = 0; j < HULL_FRACTIONS.length - 1; j += 1)
    for (let k = 0; k < sub; k += 1)
      us.push(
        HULL_FRACTIONS[j] +
          ((HULL_FRACTIONS[j + 1] - HULL_FRACTIONS[j]) * k) / sub
      );
  us.push(1);
  return us;
}

function buildHull(ctx: Ctx): void {
  const { r } = ctx;
  const { hull } = r;
  const us = hullUs(ctx.q.hullSub);
  const span = hull.xMax - hull.xMin;
  const column = (x: number): Column => {
    const s = hull.section(x);
    const half: V3[] = us.map((u) => [
      x,
      hull.halfBreadthU(s, u),
      hull.zAtU(s, u),
    ]);
    // Starboard top to bottom, the keel, port bottom to top.
    const p: V3[] = [];
    for (let i = half.length - 1; i >= 0; i -= 1)
      p.push([x, -half[i][1], half[i][2]]);
    p.push([x, 0, hull.zAtU(s, 0)]);
    for (const h of half) p.push(h);
    // Girth from the deck edge down, the same on both sides.
    const girthHalf: number[] = [0];
    for (let i = half.length - 1; i > 0; i -= 1) {
      const a = half[i];
      const b = half[i - 1];
      girthHalf.push(
        girthHalf[girthHalf.length - 1] + Math.hypot(a[1] - b[1], a[2] - b[2])
      );
    }
    const keelGirth = girthHalf[girthHalf.length - 1] + half[0][1];
    const g = [...girthHalf, keelGirth, ...girthHalf.slice().reverse()];
    const sheer = r.spec.sheerZ(x);
    return {
      p,
      uv: g.map((v) => [x / PLATE_TILE_X, v / PLATE_TILE_Y]),
      uv1: g.map((v) => [(x - hull.xMin) / span, v / 40]),
      extra: repeat(r.sheerLineZ?.(x) ?? sheer, p.length),
    };
  };
  const res = grid(ctx, ctx.d.hull, hull.xMin, hull.xMax, column);
  if (res && r.flatTransom && ctx.part !== "bow")
    flatTransom(ctx, column(hull.xMin));
  if (!res || !res.cut || ctx.breakX === null) return;

  // The break: the hull is left open (drawn double-sided, dark inside),
  // with torn deck ledges and a dark bulkhead a few metres in.
  const inward = ctx.part === "bow" ? 1 : -1;
  const capX = ctx.breakX + inward * (TEAR_AMPLITUDE + 2.2);
  const cap = column(capX).p;
  polygon(ctx.d.paint, cap, capFacing(ctx), rgb(COLORS.interior));
  const ledge = rgb(COLORS.ledge);
  const x0 = ctx.breakX - TEAR_AMPLITUDE - 2.2;
  const x1 = ctx.breakX + TEAR_AMPLITUDE + 2.2;
  for (const deck of r.ledgeDecks ?? ["C", "D", "E", "F", "G", "Orlop"]) {
    const plate = (x: number, down: boolean): Column => {
      const z = r.deckZ(deck, x);
      const w = Math.max(
        0,
        hull.halfBreadth(x, Math.min(z, hull.zTop(x) - 0.01)) - 0.08
      );
      const p: V3[] = [];
      for (let k = 0; k <= 4; k += 1) {
        const y = w * (1 - (2 * k) / 4);
        p.push([x, down ? -y : y, down ? z - 0.25 : z]);
      }
      return { p, color: repeat(ledge, p.length) };
    };
    grid(ctx, ctx.d.paint, x0, x1, (x) => plate(x, false));
    grid(ctx, ctx.d.paint, x0, x1, (x) => plate(x, true));
  }
}

/**
 * A flat transom (`ShipRecipe.flatTransom`): the after end's outline filled
 * row by row with its own vertices, so its corners stay sharp, in the
 * hull's list (painted by height as her sides are).
 */
function flatTransom(ctx: Ctx, end: Column): void {
  const buf = ctx.d.hull;
  const n = end.p.length;
  // Starboard runs from the top down, port from the keel up: row i's two
  // ends are points i and n - 1 - i.
  const ids = end.p.map((p, i) =>
    buf.vertex(p, undefined, end.uv?.[i], end.uv1?.[i], end.extra?.[i])
  );
  for (let i = 0; i < (n - 1) / 2; i += 1) {
    const [a, b] = [ids[i], ids[i + 1]];
    const [c, d] = [ids[n - 2 - i], ids[n - 1 - i]];
    if (b !== c) buf.tri(b, a, c);
    buf.tri(c, a, d);
  }
}

// ---------------------------------------------------------------------------
// Superstructure.

interface BandSpec {
  x0: number;
  x1: number;
  zb: (x: number) => number;
  h: number;
  /** y extent at x: [starboard, port]. */
  yr: (x: number) => [number, number];
  wall: RGB;
  roof: "deck" | "paint" | "skylight" | "none";
  roofColor?: RGB;
  ends: boolean;
  /** Underside (a slab seen from below). */
  under?: boolean;
  /** A deck or painted roof this much higher on the centre line. */
  camber?: number;
  /** The walls (sides and ends) go here (default the paint list). */
  wallBuf?: GeoBuffer;
  /** The painted roof, underside and torn end (default the paint list). */
  roofBuf?: GeoBuffer;
  /** Everything (walls, painted roof, underside) goes here instead. */
  buf?: GeoBuffer;
  /** A painted roof's cells whose middle passes `test` go to `buf`. */
  roofRoute?: { test: (c: V3) => boolean; buf: GeoBuffer };
  /**
   * How far forward a point at x, share k (0 foot, 1 top) up the band, is
   * moved (a raked front, `Block.rakeFwd`); none by default.
   */
  lean?: (x: number, k: number) => number;
}

function band(ctx: Ctx, o: BandSpec): void {
  const paint = o.buf ?? o.roofBuf ?? ctx.d.paint;
  const walls = o.buf ?? o.wallBuf ?? paint;
  const rowsWall = [0, 0.5, 1];
  // A point's x at height share k up the band (leaning forward if asked).
  const lean = o.lean;
  const xk = lean ? (x: number, k: number) => x + lean(x, k) : (x: number) => x;
  const port = grid(ctx, walls, o.x0, o.x1, (x) => ({
    p: rowsWall.map((k): V3 => [xk(x, k), o.yr(x)[1], o.zb(x) + o.h * k]),
    color: repeat(o.wall, 3),
  }));
  if (!port) return;
  const stbd = grid(ctx, walls, o.x0, o.x1, (x) => ({
    p: rowsWall.map((k): V3 => [
      xk(x, 1 - k),
      o.yr(x)[0],
      o.zb(x) + o.h * (1 - k),
    ]),
    color: repeat(o.wall, 3),
  }));
  const across = (x: number, z: number, n: number, down = false): V3[] => {
    const [lo, hi] = o.yr(x);
    const out: V3[] = [];
    // The roof (not the underside) at the top of a leaning band.
    const xr = xk(x, down ? 0 : 1);
    for (let k = 0; k <= n; k += 1) {
      const t = k / n;
      out.push([xr, down ? lo + (hi - lo) * t : hi + (lo - hi) * t, z]);
    }
    return out;
  };
  /** The roof's row across at x, cambered when asked. */
  const roofRow = (x: number): V3[] => {
    const camber = o.camber;
    if (!camber) return across(x, o.zb(x) + o.h, 4);
    const [lo, hi] = o.yr(x);
    const mid = (lo + hi) / 2;
    const half = Math.max(1e-6, (hi - lo) / 2);
    return across(x, o.zb(x) + o.h, 8).map(([px, py, pz]): V3 => {
      const t = (py - mid) / half;
      return [px, py, pz + camber * (1 - t * t)];
    });
  };
  let roof: GridResult | null = null;
  if (o.roof === "deck") {
    roof = grid(ctx, ctx.d.deck, o.x0, o.x1, (x) => {
      const p = roofRow(x);
      return {
        p,
        color: repeat(o.roofColor ?? [1, 1, 1], p.length),
        uv: p.map((v) => [v[0] / PLANK_TILE, v[1] / PLANK_TILE]),
      };
    });
  } else if (o.roof === "paint") {
    roof = grid(
      ctx,
      paint,
      o.x0,
      o.x1,
      (x) => {
        const p = roofRow(x);
        return { p, color: repeat(o.roofColor ?? rgb(COLORS.roof), p.length) };
      },
      o.roofRoute
    );
  } else if (o.roof === "skylight") {
    roof = grid(ctx, paint, o.x0, o.x1, (x) => {
      const [lo, hi] = o.yr(x);
      const z = o.zb(x) + o.h;
      const p: V3[] = [
        [x, hi, z],
        [x, (hi + lo) / 2, z + Math.min(0.9, (hi - lo) * 0.16)],
        [x, lo, z],
      ];
      return { p, color: repeat(o.roofColor ?? rgb(COLORS.skylight), 3) };
    });
  }
  if (o.under) {
    grid(ctx, paint, o.x0, o.x1, (x) => {
      const p = across(x, o.zb(x), 4, true);
      return { p, color: repeat(o.wall, p.length) };
    });
  }
  const endWall = (x: number, facing: V3) => {
    const [lo, hi] = o.yr(x);
    const z = o.zb(x);
    if (hi - lo < 0.05) return;
    quad(
      walls,
      [
        [xk(x, 0), lo, z],
        [xk(x, 0), hi, z],
        [xk(x, 1), hi, z + o.h],
        [xk(x, 1), lo, z + o.h],
      ],
      facing,
      o.wall
    );
  };
  if (port.cut && port.cutPts && stbd?.cutPts) {
    // Close the torn end: walls and roof outline, dark inside.
    const outline: V3[] = [...port.cutPts];
    if (roof?.cutPts) outline.push(...roof.cutPts.slice(1, -1));
    outline.push(...stbd.cutPts);
    polygon(paint, outline, capFacing(ctx), rgb(COLORS.interior));
  }
  if (o.ends) {
    if (port.cut !== "lo") endWall(o.x0, [-1, 0, 0]);
    if (port.cut !== "hi") endWall(o.x1, [1, 0, 0]);
  }
}

function buildSuperstructure(ctx: Ctx): void {
  const { r } = ctx;
  if (r.blocks) {
    buildBlocks(ctx, r.blocks);
    return;
  }
  const L = r.layout;
  const edge = (x: number) => r.hull.topHalfBreadth(x);
  const full =
    (inset: number) =>
    (x: number): [number, number] => {
      const e = Math.max(0, edge(x) - inset);
      return [-e, e];
    };
  const white = rgb(COLORS.white);
  const pine = rgb(COLORS.pine);
  const pitch = rgb(COLORS.pitchPine);
  const C = (x: number) => r.deckZ("C", x);
  const B = (x: number) => r.deckZ("B", x);
  const A = (x: number) => r.deckZ("A", x);
  const Boat = (x: number) => r.deckZ("Boat", x);
  const hCB = r.deckZ("B", 0) - r.deckZ("C", 0);
  const hBA = r.deckZ("A", 0) - r.deckZ("B", 0);
  const hABoat = r.deckZ("Boat", 0) - r.deckZ("A", 0);
  // The Olympic's walls go to the dazzle list (switched by her paint).
  const dz = r.dazzleWalls ? { wallBuf: ctx.d.dazzle } : {};
  const walls = r.paint?.walls === undefined ? white : rgb(r.paint.walls);

  // C deck to B: the forecastle, the bridge deck and the poop, flush with
  // the hull (white above the black).
  band(ctx, {
    x0: L.forecastleFrom,
    x1: L.stemX - 0.02,
    zb: C,
    h: hCB,
    yr: full(0),
    wall: walls,
    ...dz,
    roof: "deck",
    roofColor: pitch,
    ends: true,
  });
  band(ctx, {
    x0: L.bridgeDeckFrom,
    x1: L.bridgeDeckTo,
    zb: C,
    h: hCB,
    yr: full(0),
    wall: walls,
    ...dz,
    roof: "deck",
    roofColor: pine,
    ends: true,
  });
  band(ctx, {
    x0: L.sternX + 0.02,
    x1: L.poopTo,
    zb: C,
    h: hCB,
    yr: full(0),
    wall: walls,
    ...dz,
    roof: "deck",
    roofColor: pitch,
    ends: true,
  });
  // The well decks.
  for (const [x0, x1] of [
    [L.bridgeDeckTo, L.forecastleFrom],
    [L.poopTo, L.bridgeDeckFrom],
  ]) {
    grid(ctx, ctx.d.deck, x0, x1, (x) => {
      const e = edge(x) - 0.02;
      const p: V3[] = [0, 1, 2, 3, 4].map((k) => [x, e * (1 - k / 2), C(x)]);
      return {
        p,
        color: repeat(pitch, 5),
        uv: p.map((v) => [v[0] / PLANK_TILE, v[1] / PLANK_TILE]),
      };
    });
  }
  // B deck to A: the B deck house, flush; its roof is the A deck.
  band(ctx, {
    x0: L.boatDeckFrom,
    x1: L.bridgeDeckTo,
    zb: B,
    h: hBA,
    yr: full(0),
    wall: walls,
    ...dz,
    roof: "deck",
    roofColor: pine,
    ends: true,
  });
  // A deck: the house inside the promenade, the screen along the enclosed
  // forward promenade, stanchions along the open after one.
  const slab = 0.32;
  band(ctx, {
    x0: L.boatDeckFrom,
    x1: L.boatDeckTo,
    zb: A,
    h: hABoat - slab,
    yr: full(L.aHouseInset),
    wall: walls,
    ...dz,
    roof: "none",
    ends: true,
  });
  // (None where the whole promenade is open: the Olympic's.)
  if (L.promenadeEnclosedFrom < L.boatDeckTo)
    band(ctx, {
      x0: L.promenadeEnclosedFrom,
      x1: L.boatDeckTo,
      zb: A,
      h: hABoat - slab,
      yr: full(0.05),
      wall: walls,
      ...dz,
      roof: "none",
      ends: false,
    });
  for (const s of [1, -1]) {
    // The promenade's forward end screen, beside the house front.
    const x = L.boatDeckTo;
    const e = edge(x);
    const p0: V3 = [x, s * (e - L.aHouseInset), A(x)];
    const p1: V3 = [x, s * e, A(x)];
    const pts: V3[] = [
      p0,
      p1,
      [p1[0], p1[1], p1[2] + hABoat - slab],
      [p0[0], p0[1], p0[2] + hABoat - slab],
    ];
    if (inPart(ctx, pts[0]))
      quad(
        r.dazzleWalls ? ctx.d.dazzle : ctx.d.paint,
        pts as [V3, V3, V3, V3],
        [1, 0, 0],
        walls
      );
  }
  for (let x = L.boatDeckFrom + 1.2; x < L.promenadeEnclosedFrom; x += 3.05)
    for (const s of [1, -1]) {
      const c: V3 = [x, s * (edge(x) - 0.16), A(x) + (hABoat - slab) / 2];
      if (inPart(ctx, c))
        box(ctx.d.paint, c, [0.22, 0.22, hABoat - slab], white);
    }
  // The boat deck: a planked slab, white beneath.
  band(ctx, {
    x0: L.boatDeckFrom,
    x1: L.boatDeckTo,
    zb: (x) => Boat(x) - slab,
    h: slab,
    yr: full(0.02),
    wall: walls,
    ...dz,
    roof: "deck",
    roofColor: pine,
    ends: true,
    under: true,
  });

  // Boat deck houses.
  for (const h of r.houses) buildHouse(ctx, h);
  for (const d of r.domes) {
    const c: V3 = [d.x, 0, d.z];
    if (!inPart(ctx, c)) continue;
    const buf = d.walkHidden ? ctx.d.walkHidden : ctx.d.paint;
    dome(buf, c, d.a, d.b, d.c, 20, 6, rgb(COLORS.glass));
    cylinder(
      buf,
      [d.x, 0, d.z - 0.25],
      [d.x, 0, d.z + 0.05],
      1,
      1,
      24,
      white,
      { start: false, end: false },
      [d.a + 0.15, d.b + 0.15]
    );
  }
  // The navigating bridge's windbreak across the ship.
  {
    const x = L.boatDeckTo - 0.1;
    const e = edge(x);
    const c: V3 = [x, 0, Boat(x) + 0.6];
    if (inPart(ctx, c)) box(ctx.d.paint, c, [0.2, 2 * e, 1.2], white);
  }
  // Docking bridge across the after end of the poop.
  {
    const x = -127.4;
    const z = B(x) + 2.7;
    const e = edge(x) + 0.5;
    const c: V3 = [x, 0, z];
    if (inPart(ctx, c)) {
      box(ctx.d.paint, c, [1.6, 2 * e, 0.22], white);
      box(ctx.d.paint, [x, 0, z + 1.2], [2.4, 3.2, 2.2], white);
      box(ctx.d.paint, [x, 0, z + 2.35], [2.6, 3.4, 0.12], rgb(COLORS.roof));
      for (const s of [1, -1])
        for (const y of [e - 0.4, 2.0])
          box(
            ctx.d.paint,
            [x, s * y, (B(x) + z) / 2],
            [0.18, 0.18, z - B(x)],
            white
          );
      if (ctx.q.rails) {
        for (const dx of [-0.75, 0.75]) {
          addLine(
            ctx,
            [x + dx, -e, z + 1.0],
            [x + dx, e, z + 1.0],
            COLORS.rail
          );
          addLine(
            ctx,
            [x + dx, -e, z + 0.5],
            [x + dx, e, z + 0.5],
            COLORS.rail
          );
        }
      }
    }
  }
}

/**
 * Superstructure from the recipe's tiers (the Lusitania's): each a band
 * following the sheer, flush with the side or set in, a strip (a
 * bulwark), or the hull's own plating carried up (a raised foredeck);
 * then the houses and domes on top.
 */
function buildBlocks(ctx: Ctx, blocks: Block[]): void {
  const { r } = ctx;
  // Every tier samples the deck edge at the same columns: sample it once.
  const edges = new Map<number, number>();
  const edge = (x: number): number => {
    let e = edges.get(x);
    if (e === undefined) {
      e = r.hull.topHalfBreadth(x);
      edges.set(x, e);
    }
    return e;
  };
  for (const b of blocks) {
    const zb = (x: number) => r.deckZ(b.deck, x) + (b.dz ?? 0);
    const R = b.roundFwd ?? 0;
    const RA = b.roundAft ?? 0;
    const hw = (x: number): number => {
      const w =
        b.halfWidthAt?.(x) ??
        b.halfWidth ??
        Math.max(0, edge(x) - (b.inset ?? 0));
      if (RA > 0 && x < b.x0 + RA) {
        const t = Math.min(1, (b.x0 + RA - x) / RA);
        return w * Math.sqrt(Math.max(0, 1 - t * t));
      }
      if (R <= 0 || x <= b.x1 - R) return w;
      const t = Math.min(1, (x - (b.x1 - R)) / R);
      return w * Math.sqrt(Math.max(0, 1 - t * t));
    };
    if (b.wall === "plating") {
      platingBlock(ctx, b, zb, hw);
      continue;
    }
    const roof: BandSpec["roof"] =
      b.roof === "pine" || b.roof === "pitch" ? "deck" : b.roof;
    const rake = b.rakeFwd;
    const o: Omit<BandSpec, "yr"> = {
      x0: b.x0,
      x1: b.x1,
      zb,
      h: b.h,
      wall: rgb(
        b.wallColor ?? (b.wall === "shade" ? COLORS.shade : COLORS.white)
      ),
      roof,
      roofColor:
        b.roofColor !== undefined
          ? rgb(b.roofColor)
          : b.roof === "pitch"
            ? rgb(COLORS.pitchPine)
            : b.roof === "pine"
              ? rgb(COLORS.pine)
              : undefined,
      ends: b.ends ?? true,
      under: b.under,
      camber: b.camber,
      ...(b.dazzle ? { wallBuf: ctx.d.dazzle } : {}),
      ...(b.walkHidden ? { buf: ctx.d.walkHidden } : {}),
      ...(b.walkHiddenRoof
        ? { roofRoute: hiddenRoof(b.walkHiddenRoof, ctx) }
        : {}),
      ...(rake
        ? {
            lean: (x: number, k: number) =>
              ((rake.foot ?? 0) + rake.lean * k) *
              Math.min(1, Math.max(0, (x - (b.x1 - rake.over)) / rake.over)),
          }
        : {}),
    };
    const strip = b.strip;
    if (strip) {
      band(ctx, { ...o, yr: (x) => [hw(x) - strip, hw(x)] });
      band(ctx, { ...o, yr: (x) => [-hw(x), -hw(x) + strip] });
    } else {
      band(ctx, { ...o, yr: (x) => [-hw(x), hw(x)] });
    }
  }
  for (const h of r.houses) buildHouse(ctx, h);
  for (const d of r.domes) {
    const c: V3 = [d.x, 0, d.z];
    if (!inPart(ctx, c)) continue;
    const buf = d.walkHidden ? ctx.d.walkHidden : ctx.d.paint;
    dome(buf, c, d.a, d.b, d.c, 20, 6, rgb(COLORS.glass));
    cylinder(
      buf,
      [d.x, 0, d.z - 0.25],
      [d.x, 0, d.z + 0.05],
      1,
      1,
      24,
      rgb(COLORS.white),
      { start: false, end: false },
      [d.a + 0.15, d.b + 0.15]
    );
  }
}

/** A block's walk-hidden roof cells: middles in its box go to "walk-hidden". */
function hiddenRoof(
  box: NonNullable<Block["walkHiddenRoof"]>,
  ctx: Ctx
): { test: (c: V3) => boolean; buf: GeoBuffer } {
  return {
    test: (c) =>
      c[0] > box.x0 && c[0] < box.x1 && Math.abs(c[1]) < box.halfWidth,
    buf: ctx.d.walkHidden,
  };
}

/**
 * The hull's plating carried above the sheer (the hull material, so the
 * plates, rivets and paint run on unbroken), with a planked deck on top.
 */
function platingBlock(
  ctx: Ctx,
  b: Block,
  zb: (x: number) => number,
  hw: (x: number) => number
): void {
  const { r } = ctx;
  const span = r.hull.xMax - r.hull.xMin;
  const rows = [0, 0.5, 1];
  // Its height at x: `h`, or up to a level top (`topZ`).
  const top = b.topZ;
  const hAt = (x: number): number => (top === undefined ? b.h : top - zb(x));
  const wall = (x: number, s: 1 | -1): Column => {
    const sheer = r.spec.sheerZ(x);
    const p = rows.map((k): V3 => [
      x,
      s * hw(x),
      zb(x) + hAt(x) * (s > 0 ? k : 1 - k),
    ]);
    // Girth runs down from the deck edge, so it is negative up here.
    const g = p.map((q) => sheer - q[2]);
    return {
      p,
      uv: g.map((v) => [x / PLATE_TILE_X, v / PLATE_TILE_Y]),
      uv1: g.map((v) => [(x - r.hull.xMin) / span, v / 40]),
      extra: repeat(r.sheerLineZ?.(x) ?? sheer, p.length),
    };
  };
  // Carried to the stem it closes on it (the sides meet only at the very
  // end), or a slit is left up the stem, dark inside.
  const x1 = r.hull.xMax - b.x1 < 0.5 ? r.hull.xMax : b.x1;
  const port = grid(ctx, ctx.d.hull, b.x0, x1, (x) => wall(x, 1));
  if (!port) return;
  const stbd = grid(ctx, ctx.d.hull, b.x0, x1, (x) => wall(x, -1));
  if (b.roof === "pine" || b.roof === "pitch") {
    const color = rgb(
      b.roofColor ?? (b.roof === "pitch" ? COLORS.pitchPine : COLORS.pine)
    );
    grid(ctx, ctx.d.deck, b.x0, b.x1, (x) => {
      const w = hw(x);
      const p: V3[] = [0, 1, 2, 3, 4].map((k) => [
        x,
        w * (1 - k / 2),
        zb(x) + hAt(x),
      ]);
      return {
        p,
        color: repeat(color, p.length),
        uv: p.map((v) => [v[0] / PLANK_TILE, v[1] / PLANK_TILE]),
      };
    });
  }
  if (port.cut && port.cutPts && stbd?.cutPts)
    polygon(
      ctx.d.paint,
      [...port.cutPts, ...stbd.cutPts],
      capFacing(ctx),
      rgb(COLORS.interior)
    );
}

function buildHouse(ctx: Ctx, h: House): void {
  const white = rgb(h.wallColor ?? COLORS.white);
  const z = (x: number) => h.z0 + ((h.z1 - h.z0) * (x - h.x0)) / (h.x1 - h.x0);
  band(ctx, {
    x0: h.x0,
    x1: h.x1,
    zb: z,
    h: h.h,
    yr: () => [h.y0, h.y1],
    wall: white,
    roof: h.roof === "skylight" ? "skylight" : "paint",
    ends: true,
    ...(h.wood
      ? {
          roofBuf: ctx.d.wood,
          wallBuf: h.dazzle ? ctx.d.woodDazzle : ctx.d.wood,
        }
      : h.dazzle
        ? { wallBuf: ctx.d.dazzle }
        : {}),
  });
}

// ---------------------------------------------------------------------------
// Masts, davits, cranes and deck fittings (all in the paint list).

/**
 * A mast in the ship frame, in her mast paint (`ShipPaint.mast`), its pole
 * in `pieces` lengths (rings between them, so it can be bent).
 */
function drawMast(
  paint: GeoBuffer,
  r: ShipRecipe,
  m: MastRecipe,
  q: QualitySettings,
  pieces = 1
): void {
  const seg = q.cylSeg;
  if (m.shapes) drawShapes(paint, m.shapes, q);
  // A warship's collar is in her own grey.
  const white = rgb(
    m.shapes ? (r.paint?.fittings ?? COLORS.white) : COLORS.white
  );
  const lean = Math.tan(m.rake);
  const at = (z: number): V3 => [m.x - lean * (z - m.baseZ), 0, z];
  const color = rgb(r.paint?.mast ?? COLORS.mast);
  const z0 = m.baseZ - 0.2;
  // Exact ends (one piece draws as the merged mast always has).
  const zAt = (k: number) =>
    k === pieces ? m.topZ : z0 + ((m.topZ - z0) * k) / pieces;
  const rAt = (k: number) =>
    k === pieces ? m.r1 : m.r0 + ((m.r1 - m.r0) * k) / pieces;
  for (let k = 0; k < pieces; k += 1)
    cylinder(paint, at(zAt(k)), at(zAt(k + 1)), rAt(k), rAt(k + 1), seg, color);
  cylinder(
    paint,
    at(m.baseZ),
    at(m.baseZ + 1.0),
    m.r0 + 0.25,
    m.r0 + 0.1,
    seg,
    white
  );
  // Spreaders for the wireless aerial.
  if (m.yard !== false) box(paint, at(m.topZ - 0.6), [0.25, 3.6, 0.2], color);
  if (m.crowsNest) {
    const n = m.crowsNest;
    cylinder(
      paint,
      at(n.z),
      at(n.z + n.h),
      n.r,
      n.r,
      seg + 4,
      n.mastPaint ? color : white
    );
    cylinder(
      paint,
      at(n.z - 0.15),
      at(n.z),
      n.r + 0.15,
      n.r + 0.15,
      seg + 4,
      color
    );
  }
}

/** A plated shape (`Solid`): flat plates, turned to face out. */
function drawSolid(buf: GeoBuffer, s: Solid): void {
  const color = rgb(s.color);
  const first = s.rings[0];
  const last = s.rings[s.rings.length - 1];
  const middle = (ring: V3[]): V3 =>
    scale(ring.reduce(add, [0, 0, 0] as V3), 1 / ring.length);
  // The first ring's area vector, against the way the rings go: which way
  // round its corners run.
  const c = middle(first);
  let area: V3 = [0, 0, 0];
  first.forEach((p, i) => {
    area = add(area, cross(sub(p, c), sub(first[(i + 1) % first.length], c)));
  });
  const along = sub(middle(last), c);
  const flip = dot(area, along) < 0;
  for (let i = 0; i + 1 < s.rings.length; i += 1)
    for (let j = 0; j < first.length; j += 1) {
      const k = (j + 1) % first.length;
      const pts = [
        s.rings[i][j],
        s.rings[i][k],
        s.rings[i + 1][k],
        s.rings[i + 1][j],
      ].map((p) => buf.vertex(p, color));
      const [a, b, d, e] = flip ? pts.reverse() : pts;
      buf.tri(a, b, d);
      buf.tri(a, d, e);
    }
  polygon(buf, first, scale(along, -1), color);
  polygon(buf, last, along, s.top === undefined ? color : rgb(s.top));
}

/** Boxes, plated shapes, rounds and panels into `buf`. */
function drawShapes(
  buf: GeoBuffer,
  shapes: Partial<MastShapes>,
  q: QualitySettings,
  isIn: (p: V3) => boolean = () => true
): void {
  const shown = (lod: number | undefined, p: V3) =>
    (lod ?? 0) <= q.detail && isIn(p);
  for (const b of shapes.boxes ?? [])
    if (shown(b.lod, b.c))
      box(buf, b.c, b.size, rgb(b.color), b.yaw ?? 0, b.pitch ?? 0);
  for (const s of shapes.solids ?? [])
    if (shown(s.lod, s.rings[0][0])) drawSolid(buf, s);
  for (const p of shapes.rounds ?? [])
    if (shown(p.lod, p.a))
      cylinder(buf, p.a, p.b, p.r0, p.r1, p.seg ?? q.cylSeg, rgb(p.color));
  for (const p of shapes.panels ?? [])
    if (shown(p.lod, p.pts[0])) quad(buf, p.pts, p.n, rgb(p.color));
}

/** Pole lengths of a mast built apart (m): short, so it bends smoothly. */
const APART_PIECE_M = 1.5;

/**
 * A mast built apart (`apartMasts`) as its own geometry: what the paint
 * mesh would hold for it, the same colours, its origin at the centre of
 * its foot (three.js axes, its length up +y), its pole in short lengths.
 */
export function mastGeometry(
  r: ShipRecipe,
  index: number,
  quality: ModelQuality
): BufferGeometry {
  const m = r.masts[index];
  const buf = new GeoBuffer({ color: true });
  const pieces = Math.ceil((m.topZ - m.baseZ) / APART_PIECE_M);
  drawMast(buf, r, m, QUALITY[quality], pieces);
  const g = buf.toGeometry();
  g.translate(-m.x, -m.baseZ, 0);
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

/** Whether a wire goes with a mast built apart: on its pole, or an aerial. */
function wireOfMast(r: ShipRecipe, w: Wire, apart: Ctx["apart"]): boolean {
  if (apart.length === 0) return false;
  if (w.kind === "aerial" && apart.includes("fore")) return true;
  const on = (m: MastRecipe, p: V3) =>
    Math.abs(p[1]) < 0.05 &&
    p[2] > m.baseZ &&
    p[2] < m.topZ + 0.5 &&
    Math.abs(p[0] - (m.x - Math.tan(m.rake) * (p[2] - m.baseZ))) < 0.05;
  return r.masts.some(
    (m) => apart.includes(m.id) && (on(m, w.a) || on(m, w.b))
  );
}

/** A rig part's paint role as a colour (`RigSpar.paint`). */
function rigColor(r: ShipRecipe, paint: RigPart["spars"][number]["paint"]) {
  return rgb(
    paint === "mast"
      ? (r.paint?.mast ?? COLORS.mast)
      : paint === "bottom"
        ? (r.paint?.hull?.bottom ?? 0x6a2419)
        : paint
  );
}

/** A rig part's spars and boxes into `buf`, ship frame. */
function drawRig(
  buf: GeoBuffer,
  r: ShipRecipe,
  part: RigPart,
  seg: number,
  detail: QualitySettings["detail"]
): void {
  for (const sp of part.spars) {
    if ((sp.lod ?? 0) > detail) continue;
    cylinder(
      buf,
      sp.a,
      sp.b,
      sp.r0,
      sp.r1,
      sp.thin ? 6 : seg,
      rigColor(r, sp.paint)
    );
  }
  for (const b of part.boxes ?? []) {
    if ((b.lod ?? 0) > detail) continue;
    box(buf, b.c, b.size, rigColor(r, b.paint), b.yaw ?? 0, b.pitch ?? 0);
  }
  for (const s of part.sails ?? [])
    if ((s.lod ?? 0) <= detail) drawSail(buf, s, detail);
  for (const p of part.prisms ?? [])
    if ((p.lod ?? 0) <= detail) drawPrism(buf, p);
  for (const s of part.skins ?? [])
    if ((s.lod ?? 0) <= detail) drawSkin(buf, s, rigColor(r, s.paint));
}

function buildFittings(ctx: Ctx): void {
  const { r, q } = ctx;
  const paint = ctx.d.paint;
  const white = rgb(r.paint?.fittings ?? COLORS.white);
  const dark = rgb(COLORS.dark);
  const seg = q.cylSeg;

  r.masts.forEach((m, i) => {
    if (m.rigged || !inPart(ctx, [m.x, 0, m.baseZ])) return;
    if (ctx.apart.includes(m.id)) ctx.d.masts.push(i);
    else drawMast(paint, r, m, q);
  });

  for (const d of r.davits) {
    const foot: V3 = [d.x, d.footY, d.z];
    if (!inPart(ctx, foot)) continue;
    const s = Math.sign(d.footY);
    box(paint, [d.x, d.footY, d.z + 0.2], [0.6, 0.6, 0.4], white);
    box(paint, [d.x, d.footY - s * 0.35, d.z + 0.75], [0.14, 0.9, 0.9], white);
    tube(
      paint,
      [
        [d.x, d.footY, d.z + 0.3],
        [d.x, d.footY, d.z + 2.9],
        [d.x, d.footY + (d.headY - d.footY) * 0.4, d.z + 4.2],
        [d.x, d.headY, d.z + 4.5],
        [d.x, d.headY, d.z + 4.0],
      ],
      0.13,
      Math.max(5, seg - 4),
      white
    );
  }

  for (const g of r.gantries ?? []) gantry(ctx, g);

  // Rig parts into the paint list and the part's lines; a movable one's
  // runs of vertices noted (`RigRange`) so the model can move it.
  (r.rig ?? []).forEach((part, i) => {
    if (!inPart(ctx, part.pivot)) return;
    const from = paint.vertexCount;
    const lineFrom = ctx.d.lines.pos.length / 3;
    drawRig(paint, r, part, q.cylSeg, q.detail);
    if (q.rigging)
      for (const w of part.wires ?? [])
        addLine(ctx, w.a, w.b, COLORS.rig, ctx.d.lines);
    if (!part.fixed)
      ctx.d.rig.push({
        index: i,
        from,
        to: paint.vertexCount,
        lineFrom,
        lineTo: ctx.d.lines.pos.length / 3,
      });
  });

  for (const c of r.cranes) {
    if (!inPart(ctx, c.p)) continue;
    const [x, y, z] = c.p;
    const s = c.scale;
    cylinder(
      paint,
      [x, y, z],
      [x, y, z + 2.1 * s],
      0.55 * s,
      0.45 * s,
      seg,
      white
    );
    box(paint, [x, y, z + 2.9 * s], [2.2 * s, 1.7 * s, 1.5 * s], white, c.yaw);
    box(
      paint,
      [x, y, z + 3.7 * s],
      [2.3 * s, 1.8 * s, 0.12],
      rgb(COLORS.roof),
      c.yaw
    );
    // Jibs topped up at rest; the small anchor crane's lies forward.
    const pitch = s < 0.8 ? 0.25 : 0.95;
    const len = 8.2 * s;
    const ox = Math.cos(c.yaw);
    const oy = Math.sin(c.yaw);
    const mid: V3 = [
      x + ox * (0.9 + (len / 2) * Math.cos(pitch)),
      y + oy * (0.9 + (len / 2) * Math.cos(pitch)),
      z + 3.0 * s + (len / 2) * Math.sin(pitch),
    ];
    box(paint, mid, [len, 0.24 * s, 0.3 * s], white, c.yaw, pitch);
  }

  for (const c of r.capstans) {
    if (!inPart(ctx, c.p)) continue;
    const [x, y, z] = c.p;
    const s = c.scale;
    cylinder(
      paint,
      [x, y, z],
      [x, y, z + 0.75 * s],
      0.42 * s,
      0.36 * s,
      seg,
      dark
    );
    cylinder(
      paint,
      [x, y, z + 0.75 * s],
      [x, y, z + 0.9 * s],
      0.5 * s,
      0.5 * s,
      seg,
      dark
    );
  }

  const tarp = rgb(COLORS.tarp);
  for (const h of r.hatches) {
    if (h.coaming) {
      hatchOnCoaming(ctx, h, h.coaming);
      continue;
    }
    const c: V3 = [(h.x0 + h.x1) / 2, 0, h.z + h.h / 2];
    if (!inPart(ctx, c)) continue;
    box(paint, c, [h.x1 - h.x0, 2 * h.hw, h.h], h.color ? rgb(h.color) : tarp);
  }

  for (const b of r.boxes ?? []) {
    if ((b.lod ?? 0) > q.detail || !inPart(ctx, b.c)) continue;
    box(paint, b.c, b.size, rgb(b.color), b.yaw ?? 0, b.pitch ?? 0);
  }
  drawShapes(paint, { solids: r.solids, rounds: r.rounds }, q, (p) =>
    inPart(ctx, p)
  );
  for (const b of r.variantBoxes ?? []) {
    if (!inPart(ctx, b.c)) continue;
    const c = rgb(b.color);
    box(ctx.d.variant, b.c, b.size, c, b.yaw ?? 0, b.pitch ?? 0);
  }

  // Bow and stern staffs.
  const wood = rgb(COLORS.wood);
  const L = r.layout;
  if (r.staffs) {
    for (const st of r.staffs)
      if (inPart(ctx, st.foot)) {
        const color = st.color === undefined ? wood : rgb(st.color);
        cylinder(paint, st.foot, st.top, 0.1, 0.05, 6, color);
      }
  } else {
    const jack: V3 = [L.stemX - 0.5, 0, r.deckZ("B", L.stemX - 0.5)];
    if (inPart(ctx, jack))
      cylinder(paint, jack, add(jack, [0.5, 0, 6.5]), 0.09, 0.05, 6, wood);
    const ensign: V3 = [L.sternX + 0.6, 0, r.deckZ("B", L.sternX + 0.6)];
    if (inPart(ctx, ensign))
      cylinder(paint, ensign, add(ensign, [-0.8, 0, 7.5]), 0.1, 0.05, 6, wood);
  }

  // Anchors in their recesses.
  for (const a of r.anchors) {
    if (!inPart(ctx, a.p)) continue;
    if (a.pocket) {
      anchorInPocket(ctx, a.p, a.side, a.pocket);
      continue;
    }
    if (a.stockless) {
      stocklessAnchor(ctx, a.p, a.side, a.stockless.size);
      continue;
    }
    const s = a.side === "port" ? 1 : -1;
    const [x, , z] = a.p;
    const on = (dx: number, dz: number, out: number): V3 => {
      const hb = r.hull.halfBreadth(x + dx, z + dz);
      return [x + dx, s * (hb + out), z + dz];
    };
    quad(
      paint,
      [
        on(-1.3, -2.1, 0.03),
        on(1.3, -2.1, 0.03),
        on(1.3, 1.6, 0.03),
        on(-1.3, 1.6, 0.03),
      ],
      [0, s, 0],
      rgb(COLORS.interior)
    );
    const anchor = rgb(0x26272a);
    const shankTop = on(0, 1.0, 0.25);
    const shankBot = on(0, -1.6, 0.25);
    box(paint, scale(add(shankTop, shankBot), 0.5), [0.34, 0.3, 2.7], anchor);
    box(paint, add(shankBot, [0, 0, -0.1]), [1.9, 0.38, 0.36], anchor);
    for (const dx of [-0.85, 0.85])
      box(
        paint,
        add(shankBot, [dx, 0, 0.45]),
        [0.42, 0.34, 1.0],
        anchor,
        0,
        dx > 0 ? 0.35 : -0.35
      );
    cylinder(
      paint,
      add(shankTop, [0, 0, 0.1]),
      add(shankTop, [0, 0, 0.45]),
      0.3,
      0.3,
      8,
      anchor
    );
  }
}

/**
 * A stockless anchor hove up against the bow (the Carpathia's): the hawse
 * pipe's lip with its dark mouth at `p`, the shank hanging from it, the
 * crown, and two flukes angled up from the crown to broad palms, all laid
 * against the plating, `size` m from the lip to the crown.
 */
function stocklessAnchor(
  ctx: Ctx,
  p: V3,
  side: "port" | "starboard",
  size: number
): void {
  const { r, q } = ctx;
  const paint = ctx.d.paint;
  const s = side === "port" ? 1 : -1;
  const [x, , z] = p;
  const iron = 0x26272a;
  /** The plating (dx, dz) from the lip. */
  const on = (dx: number, dz: number): V3 => [
    x + dx,
    s * r.hull.halfBreadth(x + dx, z + dz),
    z + dz,
  ];
  // The plating's own frame between the lip and the crown: up it, forward
  // along it, and out of it. A flared bow leans well out, so an anchor hung
  // plumb would go through it.
  const lip = on(0, 0);
  const up = norm(sub(lip, on(0, -size)));
  const along = sub(on(0.6, -size / 2), on(-0.6, -size / 2));
  const fore = norm(sub(along, scale(up, dot(along, up))));
  const flat = cross(fore, up);
  const out = scale(flat, flat[1] * s < 0 ? -1 : 1);
  // Clear of the plating wherever it swells between the two.
  let swell = 0;
  for (const dx of [-0.3, 0, 0.3])
    for (let k = 0; k <= 4; k += 1)
      swell = Math.max(
        swell,
        dot(sub(on(dx * size, (-size * k) / 4), lip), out)
      );
  /** `f` m forward, `u` m up and `o` m out from the lip, on the plating. */
  const at = (f: number, u: number, o: number): V3 =>
    add(lip, add(add(scale(fore, f), scale(up, u)), scale(out, swell + o)));
  /** A bar from (f, u) to (f, u): its width at each end, its depth out. */
  const bar = (
    [f0, u0]: [number, number],
    [f1, u1]: [number, number],
    w0: number,
    w1: number,
    o0: number,
    o1: number
  ): void => {
    const l = Math.hypot(f1 - f0, u1 - u0);
    const nf = -(u1 - u0) / l;
    const nu = (f1 - f0) / l;
    const ring = (f: number, u: number, w: number): V3[] =>
      (
        [
          [-1, o0],
          [1, o0],
          [1, o1],
          [-1, o1],
        ] as const
      ).map(([k, o]) => at(f + (nf * w * k) / 2, u + (nu * w * k) / 2, o));
    drawSolid(paint, {
      rings: [ring(f0, u0, w0), ring(f1, u1, w1)],
      color: iron,
    });
  };
  // The hawse pipe's lip, a short thick ring standing off the side.
  const off = (o: number): V3 => add(lip, scale(out, o));
  cylinder(paint, off(-0.3), off(0.22), 0.62, 0.58, q.cylSeg + 4, rgb(iron));
  cylinder(
    paint,
    off(0.2),
    off(0.23),
    0.4,
    0.4,
    q.cylSeg + 4,
    rgb(COLORS.interior)
  );
  // The shank from the pipe's mouth to the crown, a broad block across it.
  bar([0, 0.1], [0, -size], 0.36, 0.44, 0.06, 0.4);
  bar([-size * 0.23, -size], [size * 0.23, -size], 0.5, 0.5, 0.03, 0.46);
  // Two flukes rising from the crown, 40° off the shank, to broad palms
  // that come to a point.
  const tilt = 50 * (Math.PI / 180);
  for (const dir of [1, -1]) {
    const fluke = (d: number): [number, number] => [
      dir * (size * 0.16 + d * size * Math.cos(tilt)),
      -size * 0.96 + d * size * Math.sin(tilt),
    ];
    bar(fluke(0), fluke(0.22), size * 0.1, size * 0.2, 0.06, 0.4);
    bar(fluke(0.22), fluke(0.54), size * 0.24, size * 0.04, 0.06, 0.34);
  }
}

/**
 * A set of gantry davits (the Britannic's): each arm a tapering plate
 * girder from a white pedestal at the deck edge, leaning inboard over the
 * stowed boats, its head curled outboard; a spar joins the two heads.
 */
function gantry(ctx: Ctx, g: GantryRecipe): void {
  const { r, q } = ctx;
  const paint = ctx.d.paint;
  const white = rgb(COLORS.white);
  const arm = rgb(g.color);
  const s = Math.sign(g.footY);
  const seg = Math.max(5, q.cylSeg - 4);
  const [x0, x1] = g.arms;
  if (!inPart(ctx, [g.x, g.footY, g.deckZ])) return;
  const fy = (x: number) => s * (r.hull.topHalfBreadth(x) - 0.5);
  const z0 = (x: number) => r.deckZ("Boat", x);
  const inY = (x: number) => fy(x) - s * g.reach;
  for (const ax of [x0, x1]) {
    box(paint, [ax, fy(ax), z0(ax) + 0.55], [1.1, 1.3, 1.1], white);
    // The girder: a square section, deep at the pivot, leaning inboard.
    cylinder(
      paint,
      [ax, fy(ax), z0(ax) + 1.0],
      [ax, inY(ax), z0(ax) + g.height],
      0.55,
      0.36,
      4,
      arm
    );
  }
  // The head: the arms' tops bend over into a beam fore and aft between
  // them (the falls' runway), its corners rounded.
  const top = (x: number) => z0(x) + g.height;
  const path: V3[] = [
    [x0, inY(x0), top(x0)],
    [x0 + 0.35, inY(x0), top(x0) + 0.75],
    [x0 + 1.2, inY(x0), top(x0) + 1.05],
    [x1 - 1.2, inY(x1), top(x1) + 1.05],
    [x1 - 0.35, inY(x1), top(x1) + 0.75],
    [x1, inY(x1), top(x1)],
  ];
  tube(paint, path, 0.3, seg, arm);
}

/** An open porthole: a dark hole in the plating, its glass swung in. */
function openPort(ctx: Ctx, l: LightSpot): void {
  const [u, v] = basis(l.n);
  const r = Math.min(l.w, l.h) / 2;
  const c = add(l.p, scale(l.n, 0.012));
  const pts: V3[] = [];
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    pts.push(add(c, add(scale(u, Math.cos(a) * r), scale(v, Math.sin(a) * r))));
  }
  polygon(ctx.d.paint, pts, l.n, rgb(COLORS.interior));
}

/**
 * A steel hatch cover on its coaming: the coaming from the deck at side up
 * to the cover, the cover over it, both cut by the tear like the deck.
 */
function hatchOnCoaming(
  ctx: Ctx,
  h: ShipRecipe["hatches"][number],
  coaming: NonNullable<ShipRecipe["hatches"][number]["coaming"]>
): void {
  const mid = (h.x0 + h.x1) / 2;
  const sheer = (x: number) => ctx.r.spec.sheerZ(x) - ctx.r.spec.sheerZ(mid);
  const base = ctx.r.spec.sheerZ(mid);
  band(ctx, {
    x0: mid - coaming.hx,
    x1: mid + coaming.hx,
    zb: (x) => base + sheer(x),
    h: h.z - base,
    yr: () => [-coaming.hw, coaming.hw],
    wall: rgb(coaming.color),
    roof: "none",
    ends: true,
  });
  band(ctx, {
    x0: h.x0,
    x1: h.x1,
    zb: (x) => h.z + sheer(x),
    h: h.h,
    yr: () => [-h.hw, h.hw],
    wall: rgb(h.color ?? COLORS.tarp),
    roof: "paint",
    roofColor: rgb(h.color ?? COLORS.tarp),
    ends: true,
    under: true,
  });
}

/** Bells (the Fitzgerald's on her pilothouse roof), in bronze. */
function buildBells(ctx: Ctx): void {
  for (const b of ctx.r.bells ?? []) {
    if (!inPart(ctx, b.p)) continue;
    const [x, y, z] = b.p;
    const seg = ctx.q.cylSeg + 4;
    const buf = ctx.d.bronze;
    cylinder(
      buf,
      [x, y, z],
      [x, y, z + 0.32],
      b.r,
      b.r * 0.72,
      seg,
      undefined,
      {
        start: false,
        end: false,
      }
    );
    cylinder(
      buf,
      [x, y, z + 0.32],
      [x, y, z + 0.5],
      b.r * 0.72,
      b.r * 0.35,
      seg
    );
    // The yoke it hangs from.
    box(ctx.d.paint, [x, y, z + 0.62], [0.12, 0.5, 0.12], rgb(COLORS.dark));
    const top = z + 0.62;
    for (const dy of [-0.22, 0.22])
      box(
        ctx.d.paint,
        [x, y + dy, (top + b.footZ) / 2],
        [0.08, 0.06, Math.max(0.1, top - b.footZ)],
        rgb(COLORS.dark)
      );
  }
}

/**
 * A laker's anchor pocket: a dark square recess in the bow plating, the
 * stockless anchor housed in it, its shank up into the hawse pipe.
 */
function anchorInPocket(
  ctx: Ctx,
  p: V3,
  side: "port" | "starboard",
  pocket: { w: number; h: number }
): void {
  const { r } = ctx;
  const paint = ctx.d.paint;
  const s = side === "port" ? 1 : -1;
  const [x, , z] = p;
  const on = (dx: number, dz: number, out: number): V3 => {
    const hb = r.hull.halfBreadth(x + dx, z + dz);
    return [x + dx, s * (hb + out), z + dz];
  };
  const W = pocket.w / 2;
  const H = pocket.h / 2;
  // The recess follows the bow's curve in small quads (a flat one would
  // sink into it).
  const n = 4;
  const dark = rgb(COLORS.interior);
  for (let i = 0; i < n; i += 1)
    for (let j = 0; j < n; j += 1) {
      const u0 = -W + (2 * W * i) / n;
      const u1 = -W + (2 * W * (i + 1)) / n;
      const v0 = -H + (2 * H * j) / n;
      const v1 = -H + (2 * H * (j + 1)) / n;
      quad(
        paint,
        [
          on(u0, v0, 0.04),
          on(u1, v0, 0.04),
          on(u1, v1, 0.04),
          on(u0, v1, 0.04),
        ],
        [0, s, 0],
        dark
      );
    }
  // A rim of plating round the pocket.
  const rim = rgb(0x2a1414);
  for (const [a, b] of [
    [on(-W, -H, 0.06), on(W, -H, 0.06)],
    [on(-W, H, 0.06), on(W, H, 0.06)],
  ] as [V3, V3][])
    box(paint, scale(add(a, b), 0.5), [2 * W, 0.12, 0.12], rim);
  const k = pocket.h / 3.2;
  const anchor = rgb(0x26272a);
  const shankTop = on(0, H - 0.15, 0.2);
  const shankBot = on(0, -H + 0.5 * k, 0.2);
  box(
    paint,
    scale(add(shankTop, shankBot), 0.5),
    [0.3 * k, 0.28, shankTop[2] - shankBot[2]],
    anchor
  );
  box(
    paint,
    add(shankBot, [0, 0, -0.12 * k]),
    [1.5 * k, 0.34, 0.32 * k],
    anchor
  );
  for (const dx of [-0.65, 0.65])
    box(
      paint,
      add(shankBot, [dx * k, 0, 0.35 * k]),
      [0.36 * k, 0.3, 0.85 * k],
      anchor,
      0,
      dx > 0 ? 0.35 : -0.35
    );
}

// ---------------------------------------------------------------------------
// Under water: rudder, bossings, propellers.

function buildUnderwater(ctx: Ctx): void {
  const { r, q } = ctx;
  const hullBuf = ctx.d.hull;
  const sheer = (x: number) => r.spec.sheerZ(x);
  const v = (p: V3) =>
    hullBuf.vertex(p, undefined, [0, 0], [0, 0], sheer(p[0]));
  const centre0: V3 = r.rudder.centre ?? [-134, 0, 6];
  // One rudder on the centre line, or one at each of `ys` (twin rudders).
  for (const dy of r.rudder.ys ?? [0]) {
    const rudderCentre: V3 = [centre0[0], centre0[1] + dy, centre0[2]];
    if (!inPart(ctx, rudderCentre)) continue;
    const out = r.rudder.outline;
    // No blade (a rudder built as a rig part): only its posts.
    if (out.length >= 3) {
      // Half-thickness at x: even, or tapering from the stock aft.
      const xs = out.map(([x]) => x);
      const xLead = Math.max(...xs);
      const xTrail = Math.min(...xs);
      const taper = r.rudder.taper;
      const t = (x: number): number => {
        if (!taper) return r.rudder.thickness / 2;
        const k = (xLead - x) / Math.max(1e-6, xLead - xTrail);
        return (taper.lead + (taper.trail - taper.lead) * k) / 2;
      };
      const facePort = out.map(([x, z]): V3 => [x, dy + t(x), z]);
      const faceStbd = out.map(([x, z]): V3 => [x, dy - t(x), z]);
      const flat = (pts: V3[], want: V3) => {
        // Fan from the centroid with the hull's attributes.
        const c = pts.reduce((acc, p) => add(acc, scale(p, 1 / pts.length)), [
          0, 0, 0,
        ] as V3);
        const n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
        const flip = n[1] * want[1] < 0;
        const ci = v(c);
        const ids = pts.map(v);
        for (let i = 0; i < ids.length; i += 1) {
          const a = ids[i];
          const b = ids[(i + 1) % ids.length];
          if (flip) hullBuf.tri(ci, b, a);
          else hullBuf.tri(ci, a, b);
        }
      };
      flat(facePort, [0, 1, 0]);
      flat(faceStbd, [0, -1, 0]);
      for (let i = 0; i < out.length; i += 1) {
        const j = (i + 1) % out.length;
        const a = facePort[i];
        const b = facePort[j];
        const c = faceStbd[j];
        const d = faceStbd[i];
        const mid = scale(add(add(a, b), add(c, d)), 0.25);
        const outward = sub(mid, rudderCentre);
        const n = cross(sub(b, a), sub(d, a));
        const ids = [a, b, c, d].map(v);
        if (n[0] * outward[0] + n[2] * outward[2] >= 0) {
          hullBuf.tri(ids[0], ids[1], ids[2]);
          hullBuf.tri(ids[0], ids[2], ids[3]);
        } else {
          hullBuf.tri(ids[0], ids[2], ids[1]);
          hullBuf.tri(ids[0], ids[3], ids[2]);
        }
      }
    }
    // Rudder post and the sole piece under the propeller aperture.
    const post = new GeoBuffer({ uv: true, uv1: true, extra: "aSheer" });
    const stock = r.rudder.stock;
    if (stock)
      cylinder(
        post,
        [stock.x, dy, stock.z0],
        [stock.x, dy, stock.z1],
        stock.r,
        stock.r,
        q.cylSeg + 4
      );
    if (r.rudder.posts) {
      for (const p of r.rudder.posts)
        box(post, [p.c[0], p.c[1] + dy, p.c[2]], p.size);
    } else if (!stock) {
      box(post, [-131.9, 0, 6.6], [0.55, 0.62, 12.2]);
      box(post, [-130.9, 0, 0.35], [2.6, 0.62, 0.7]);
    }
    mergeInto(hullBuf, post, sheer);
  }
  for (const b of r.bossings) {
    if (!inPart(ctx, b.to)) continue;
    // A break across a bossing leaves it with the propeller, torn short.
    let from = b.from;
    if (ctx.part === "stern" && ctx.breakX !== null)
      from = [Math.min(from[0], ctx.breakX - TEAR_AMPLITUDE), from[1], from[2]];
    if (from[0] <= b.to[0] + 1) continue;
    const tmp = new GeoBuffer({ uv: true, uv1: true, extra: "aSheer" });
    cylinder(tmp, from, b.to, b.r0, b.r1, q.cylSeg + 4, undefined, {
      start: b.nose === true,
      end: true,
    });
    mergeInto(hullBuf, tmp, sheer);
  }
  if (r.bulb && inPart(ctx, [r.bulb.x, 0, r.bulb.z])) {
    // A bulbous bow: an ellipsoid in the hull's list (its paint by height).
    const { x, z, a, b, c } = r.bulb;
    const tmp = new GeoBuffer({ uv: true, uv1: true, extra: "aSheer" });
    const seg = q.cylSeg + 8;
    const rings = 8;
    const ids: number[][] = [];
    for (let k = 0; k <= rings; k += 1) {
      const el = -Math.PI / 2 + (k / rings) * Math.PI;
      const row: number[] = [];
      for (let i = 0; i < seg; i += 1) {
        const th = (i / seg) * Math.PI * 2;
        row.push(
          tmp.vertex([
            x + a * Math.cos(el) * Math.cos(th),
            b * Math.cos(el) * Math.sin(th),
            z + c * Math.sin(el),
          ])
        );
      }
      ids.push(row);
    }
    for (let k = 0; k < rings; k += 1)
      for (let i = 0; i < seg; i += 1) {
        const j = (i + 1) % seg;
        tmp.tri(ids[k][i], ids[k][j], ids[k + 1][j]);
        tmp.tri(ids[k][i], ids[k + 1][j], ids[k + 1][i]);
      }
    mergeInto(hullBuf, tmp, sheer);
  }
  if (r.whaleback) buildWhaleback(ctx, r.whaleback);
  for (const p of r.propellers) {
    if (!inPart(ctx, p.hub)) continue;
    buildPropeller(ctx.d.bronze, p.hub, p.radius, p.blades, p.phase, q.cylSeg);
  }
}

/**
 * The whaleback (`ShipRecipe.whaleback`, the Normandie's): a rounded cover
 * over the deck from `x0` to the stem, its edges on the deck edge, its
 * crown `rise` over the deck, easing down into the stem head; an upright
 * screen closes its after end. In the hull's list, painted by height.
 */
function buildWhaleback(
  ctx: Ctx,
  w: NonNullable<ShipRecipe["whaleback"]>
): void {
  const { r, q } = ctx;
  const stem = r.hull.xMax - 0.05;
  if (!inPart(ctx, [(w.x0 + stem) / 2, 0, r.spec.sheerZ(stem)])) return;
  const sheer = (x: number) => r.spec.sheerZ(x);
  const tmp = new GeoBuffer({ uv: true, uv1: true, extra: "aSheer" });
  const cols = Math.max(8, Math.round((stem - w.x0) / (q.colStep * 1.5)));
  const segs = Math.max(6, Math.round(q.cylSeg * 1.2));
  const ids: number[][] = [];
  const crown = (x: number) => {
    const t = (x - w.x0) / (stem - w.x0);
    return w.rise * Math.sqrt(Math.max(0, 1 - t ** 4));
  };
  for (let i = 0; i <= cols; i += 1) {
    const x = w.x0 + ((stem - w.x0) * i) / cols;
    const hw = r.hull.topHalfBreadth(x);
    const z0 = sheer(x);
    const H = crown(x);
    const row: number[] = [];
    for (let k = 0; k <= segs; k += 1) {
      const th = (k / segs) * Math.PI;
      const sn = Math.sin(th);
      row.push(tmp.vertex([x, hw * Math.cos(th), z0 + H * Math.pow(sn, 0.55)]));
    }
    ids.push(row);
  }
  for (let i = 0; i < cols; i += 1)
    for (let k = 0; k < segs; k += 1) {
      // k runs port to starboard: wound to face up and out.
      tmp.tri(ids[i][k], ids[i + 1][k + 1], ids[i + 1][k]);
      tmp.tri(ids[i][k], ids[i][k + 1], ids[i + 1][k + 1]);
    }
  // The after screen: a fan from the deck's middle, facing aft.
  const x = w.x0;
  const hw = r.hull.topHalfBreadth(x);
  const mid = tmp.vertex([x, 0, sheer(x)]);
  const ring: number[] = [];
  for (let k = 0; k <= segs; k += 1) {
    const th = (k / segs) * Math.PI;
    ring.push(
      tmp.vertex([
        x,
        hw * Math.cos(th),
        sheer(x) + w.rise * Math.pow(Math.sin(th), 0.55),
      ])
    );
  }
  for (let k = 0; k < segs; k += 1) tmp.tri(mid, ring[k + 1], ring[k]);
  mergeInto(ctx.d.hull, tmp, sheer);
}

/** Copies a buffer's triangles into the hull list (zero uvs, own sheer). */
function mergeInto(
  dst: GeoBuffer,
  src: GeoBuffer,
  sheer: (x: number) => number
): void {
  const base = dst.vertexCount;
  for (let i = 0; i < src.vertexCount; i += 1) {
    const x = src.pos[i * 3];
    const yThree = src.pos[i * 3 + 1];
    const zThree = src.pos[i * 3 + 2];
    dst.vertex([x, -zThree, yThree], undefined, [0, 0], [0, 0], sheer(x));
  }
  for (const i of src.idx) dst.idx.push(base + i);
}

function buildPropeller(
  buf: GeoBuffer,
  hub: V3,
  radius: number,
  blades: number,
  phase: number,
  seg: number
): void {
  cylinder(
    buf,
    add(hub, [0.75, 0, 0]),
    add(hub, [-0.55, 0, 0]),
    0.42,
    0.55,
    seg
  );
  cylinder(
    buf,
    add(hub, [-0.55, 0, 0]),
    add(hub, [-1.5, 0, 0]),
    0.55,
    0.12,
    seg,
    undefined,
    { start: false, end: true }
  );
  const pitchLen = 1.15 * 2 * radius;
  const spans = 7;
  for (let k = 0; k < blades; k += 1) {
    const th = phase + (k / blades) * Math.PI * 2;
    const ids: number[][] = [];
    for (let i = 0; i <= spans; i += 1) {
      const t = i / spans;
      const rr = 0.5 + (radius - 0.5) * t;
      const chord =
        radius *
        (0.32 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05)) ** 0.7) *
        (1 - 0.65 * t * t * t);
      const phi = Math.atan2(pitchLen, 2 * Math.PI * rr);
      const skew = 0.35 * radius * t * t;
      const radial: V3 = [0, Math.cos(th), Math.sin(th)];
      const tangent: V3 = [0, -Math.sin(th), Math.cos(th)];
      const c = add(add(hub, scale(radial, rr)), scale(tangent, -skew));
      // The blade's chord: mostly round the hub, leaning along the shaft.
      const dir = add(
        scale(tangent, Math.cos(phi)),
        scale([1, 0, 0], -Math.sin(phi))
      );
      const half = (chord / 2) * (t > 0.97 ? 0.4 : 1);
      ids.push([
        buf.vertex(add(c, scale(dir, half))),
        buf.vertex(add(c, scale(dir, -half))),
      ]);
    }
    for (let i = 0; i < spans; i += 1) {
      buf.tri(ids[i][0], ids[i + 1][0], ids[i + 1][1]);
      buf.tri(ids[i][0], ids[i + 1][1], ids[i][1]);
    }
  }
}

// ---------------------------------------------------------------------------
// A cruise ship's parts (the Concordia's; none on the other ships).

/**
 * The Poseidon's ballroom: the drum's dark glass between white piers under
 * a cornice, the glass dome over it (one smooth lat-long shell) and its
 * ribs along every meridian and parallel (thin square tubes; left off at
 * low quality, where the rails and vents go too). All in the paint list:
 * no draw call of its own. Its lit panes are recipe lights.
 */
function buildBallroom(
  ctx: Ctx,
  b: NonNullable<ShipRecipe["ballrooms"]>[number]
): void {
  if (!inPart(ctx, [b.x, 0, b.z])) return;
  if (b.fore !== undefined || b.aft !== undefined) {
    buildDropDome(ctx, b);
    return;
  }
  const paint = ctx.d.paint;
  const R = b.radius;
  const top = b.z + b.drumH;
  const drum = rgb(b.drum);
  const white = rgb(COLORS.white);
  // The drum's glass wall and its floor's edge.
  cylinder(
    paint,
    [b.x, 0, b.z],
    [b.x, 0, top],
    R,
    R,
    b.cols * 2,
    rgb(b.glass),
    {
      start: false,
      end: false,
    }
  );
  // Piers between the windows, the cornice over them.
  for (let i = 0; i < b.cols; i += 1) {
    const t = ((i + 0.5) / b.cols) * Math.PI * 2;
    box(
      paint,
      [b.x + (R + 0.1) * Math.cos(t), (R + 0.1) * Math.sin(t), (b.z + top) / 2],
      [0.6, 0.6, b.drumH],
      drum,
      t
    );
  }
  cylinder(
    paint,
    [b.x, 0, top - 0.1],
    [b.x, 0, top + 0.5],
    R + 0.45,
    R + 0.45,
    b.cols * 2,
    white,
    { start: false, end: true }
  );
  // The glass shell.
  dome(paint, [b.x, 0, top + 0.5], R, R, b.domeH, b.cols, b.rows, rgb(b.glass));
  if (!ctx.q.vents) return;
  const rib = rgb(b.rib);
  const on = (row: number, i: number): V3 => {
    const el = (row / b.rows) * (Math.PI / 2);
    const t = (i / b.cols) * Math.PI * 2;
    const rr = R * Math.cos(el) + 0.06;
    return [
      b.x + rr * Math.cos(t),
      rr * Math.sin(t),
      top + 0.5 + (b.domeH + 0.06) * Math.sin(el),
    ];
  };
  const ribR = 0.16;
  for (let i = 0; i < b.cols; i += 1)
    for (let row = 0; row < b.rows - 1; row += 1)
      cylinder(paint, on(row, i), on(row + 1, i), ribR, ribR, 4, rib, {
        start: false,
        end: false,
      });
  for (let row = 1; row < b.rows - 1; row += 1)
    for (let i = 0; i < b.cols; i += 1)
      cylinder(paint, on(row, i), on(row, i + 1), ribR, ribR, 4, rib, {
        start: false,
        end: false,
      });
  // The lantern at the crown.
  cylinder(
    paint,
    [b.x, 0, on(b.rows - 1, 0)[2]],
    [b.x, 0, top + 0.5 + b.domeH + 0.9],
    R * Math.cos(((b.rows - 1) / b.rows) * (Math.PI / 2)) + 0.2,
    0.6,
    b.cols,
    rib,
    // Open underneath: from inside (walking) you look up its cone to the
    // sky, not at a dark disc.
    { start: false, end: true }
  );
}

/**
 * A domed room whose plan is a drop (`fore`, `aft`: the Icon's AquaDome),
 * built as `buildBallroom` builds a round one, on `domePlan`: the drum's
 * glass between piers, the cornice and its floor, the glass shell, the
 * ribs on every meridian and parallel (not at low quality) and the
 * lantern at the crown. All in the paint list.
 */
function buildDropDome(
  ctx: Ctx,
  b: NonNullable<ShipRecipe["ballrooms"]>[number]
): void {
  const paint = ctx.d.paint;
  const top = b.z + b.drumH;
  const glass = rgb(b.glass);
  const white = rgb(COLORS.white);
  const n = b.cols * 2;
  const angle = (i: number, of: number) => (i / of) * Math.PI * 2;
  // A ring of `of` points at height z, `k` out and `grow` m beyond.
  const ring = (z: number, of: number, color: RGB, k = 1, grow = 0) =>
    Array.from({ length: of }, (_, i) => {
      const [x, y] = domePlan(b, angle(i, of), k, grow);
      return paint.vertex([x, y, z], color);
    });
  const strip = (lo: number[], hi: number[]) => {
    for (let i = 0; i < lo.length; i += 1) {
      const j = (i + 1) % lo.length;
      paint.tri(lo[i], lo[j], hi[j]);
      paint.tri(lo[i], hi[j], hi[i]);
    }
  };
  // The drum's glass wall.
  strip(ring(b.z, n, glass), ring(top, n, glass));
  // Piers between the windows.
  for (let i = 0; i < b.cols; i += 1) {
    const t = angle(i + 0.5, b.cols);
    const [x, y] = domePlan(b, t, 1, 0.1);
    const [nx, ny] = domeNormal(b, t);
    box(
      paint,
      [x, y, (b.z + top) / 2],
      [0.6, 0.6, b.drumH],
      rgb(b.drum),
      Math.atan2(ny, nx)
    );
  }
  // The cornice and the floor the shell stands on.
  strip(ring(top - 0.1, n, white, 1, 0.45), ring(top + 0.5, n, white, 1, 0.45));
  const rim = ring(top + 0.5, n, white, 1, 0.45);
  const mid = paint.vertex([b.x, 0, top + 0.5], white);
  for (let i = 0; i < n; i += 1) paint.tri(mid, rim[i], rim[(i + 1) % n]);
  // The glass shell.
  const rows: number[][] = [];
  for (let r = 0; r <= b.rows; r += 1) {
    const el = (r / b.rows) * (Math.PI / 2);
    rows.push(ring(top + 0.5 + b.domeH * Math.sin(el), n, glass, Math.cos(el)));
  }
  for (let r = 0; r < b.rows; r += 1) strip(rows[r], rows[r + 1]);
  if (!ctx.q.vents) return;
  const rib = rgb(b.rib);
  const on = (row: number, i: number): V3 => {
    const el = (row / b.rows) * (Math.PI / 2);
    const [x, y] = domePlan(b, angle(i, b.cols), Math.cos(el), 0.06);
    return [x, y, top + 0.5 + (b.domeH + 0.06) * Math.sin(el)];
  };
  const ribR = 0.16;
  for (let i = 0; i < b.cols; i += 1)
    for (let row = 0; row < b.rows - 1; row += 1)
      cylinder(paint, on(row, i), on(row + 1, i), ribR, ribR, 4, rib, {
        start: false,
        end: false,
      });
  for (let row = 1; row < b.rows - 1; row += 1)
    for (let i = 0; i < b.cols; i += 1)
      cylinder(paint, on(row, i), on(row, i + 1), ribR, ribR, 4, rib, {
        start: false,
        end: false,
      });
  // The lantern at the crown.
  const crownR = Math.min(b.radius, b.fore ?? b.radius, b.aft ?? b.radius);
  cylinder(
    paint,
    [b.x, 0, on(b.rows - 1, 0)[2]],
    [b.x, 0, top + 0.5 + b.domeH + 0.9],
    crownR * Math.cos(((b.rows - 1) / b.rows) * (Math.PI / 2)) + 0.2,
    0.6,
    b.cols,
    rib,
    { start: false, end: true }
  );
}

function buildCruiseParts(ctx: Ctx): void {
  const { r, q } = ctx;
  const paint = ctx.d.paint;
  const seg = q.cylSeg;
  for (const sl of r.slides ?? []) {
    if ((sl.lod ?? 0) > q.detail || !inPart(ctx, sl.points[0])) continue;
    tube(paint, sl.points, sl.r, Math.max(6, seg), rgb(sl.color));
  }
  const white = rgb(0xf2f2ee);
  for (const d of r.radomes ?? []) {
    if (!inPart(ctx, d.p)) continue;
    const [x, y, z] = d.p;
    dome(paint, d.p, d.r, d.r, d.r, seg + 4, 4, white);
    cylinder(
      paint,
      [x, y, z - d.r * 1.1],
      [x, y, z],
      d.r * 0.25,
      d.r,
      seg + 4,
      white,
      { start: true, end: false }
    );
  }
  for (const c of r.canisters ?? []) {
    if (!inPart(ctx, c.c)) continue;
    const [x, y, z] = c.c;
    cylinder(
      paint,
      [x - c.len / 2, y, z],
      [x + c.len / 2, y, z],
      c.r,
      c.r,
      Math.max(6, seg - 4),
      white
    );
  }
  for (const b of r.ballrooms ?? []) buildBallroom(ctx, b);
  const dark = rgb(COLORS.interior);
  for (const t of r.thrusters ?? []) {
    if (!inPart(ctx, [t.x, 0, t.z])) continue;
    for (const s of [1, -1] as const) {
      const pts: V3[] = [];
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        const x = t.x + Math.cos(a) * t.r;
        const z = t.z + Math.sin(a) * t.r;
        pts.push([x, s * (r.hull.halfBreadth(x, z) + 0.03), z]);
      }
      polygon(paint, pts, [0, s, 0], dark);
    }
  }
}

// ---------------------------------------------------------------------------
// Names on the bow and the counter.

function buildNames(ctx: Ctx): void {
  const { r } = ctx;
  const buf = ctx.d.decal;
  for (const n of r.names) {
    const centre: V3 = n.where === "bow" ? [n.x, 0, n.z] : [n.x + 2, 0, n.z];
    if (!inPart(ctx, centre)) continue;
    const cols = 16;
    const pts: V3[][] = [];
    const uvs: [number, number][][] = [];
    // Bow names use the top half of the texture, the stern the bottom half
    // (or the board's own part of it: the Icon's emblem).
    const [u0, v0, u1, v1] =
      n.uv ?? (n.where === "bow" ? [0, 0.5, 1, 1] : [0, 0, 1, 0.5]);
    // Rows up the board: its two edges, or more where it curves in height.
    const ks = n.rows
      ? Array.from({ length: n.rows + 1 }, (_, j) => j / n.rows!)
      : [0, 1];
    for (let i = 0; i <= cols; i += 1) {
      const u = i / cols;
      const row: V3[] = [];
      const rowUv: [number, number][] = [];
      for (const k of ks) {
        const z = n.z + (k - 0.5) * n.height;
        if (n.side === "aft" && n.plane !== undefined) {
          // A flat board facing aft (the Icon's canyon wall).
          row.push([n.plane - 0.05, (n.y ?? 0) + (0.5 - u) * n.width, z]);
        } else if (n.side === "aft") {
          // Round the counter: port on the left as you look forward. Stand
          // off along the surface's normal (not just aft), or the letters
          // sink into the hull where the counter curves round to the sides.
          const y = (0.5 - u) * n.width;
          const e = 0.05;
          const slope =
            (counterX(r, y + e, z) - counterX(r, y - e, z)) / (2 * e);
          const len = Math.hypot(1, slope);
          const off = 0.07;
          row.push([counterX(r, y, z) - off / len, y + (off * slope) / len, z]);
        } else {
          const s = n.side === "port" ? 1 : -1;
          // Read left to right from outboard: aft-to-fore to starboard.
          const x = n.x + (n.side === "port" ? 0.5 - u : u - 0.5) * n.width;
          // Above the sheer (a raised foredeck's plating) the side is
          // upright at the deck edge's breadth.
          const hb =
            n.plane !== undefined
              ? n.plane
              : n.surface
                ? n.surface.halfBreadth(x, z)
                : z > r.hull.zTop(x)
                  ? r.hull.topHalfBreadth(x)
                  : r.hull.halfBreadth(x, z);
          row.push([x, s * (hb + 0.035), z]);
        }
        rowUv.push([u0 + u * (u1 - u0), v0 + k * (v1 - v0)]);
      }
      pts.push(row);
      uvs.push(rowUv);
    }
    const want: V3 =
      n.side === "aft"
        ? [-1, 0, 0]
        : n.side === "port"
          ? [0, 1, 0]
          : [0, -1, 0];
    const normal = cross(sub(pts[1][0], pts[0][0]), sub(pts[0][1], pts[0][0]));
    const flip = normal[0] * want[0] + normal[1] * want[1] < 0;
    const ids = pts.map((row, i) =>
      row.map((p, k) => buf.vertex(p, undefined, uvs[i][k]))
    );
    for (let i = 0; i < cols; i += 1)
      for (let j = 0; j < ks.length - 1; j += 1) {
        const a = ids[i][j];
        const b = ids[i + 1][j];
        const c = ids[i + 1][j + 1];
        const d = ids[i][j + 1];
        if (flip) {
          buf.tri(a, c, b);
          buf.tri(a, d, c);
        } else {
          buf.tri(a, b, c);
          buf.tri(a, c, d);
        }
      }
  }
}

/**
 * Five-pointed stars on her counter (`ShipRecipe.counterStars`), facing
 * aft just proud of it, each point following its curve.
 */
function buildCounterStars(ctx: Ctx): void {
  const { r } = ctx;
  for (const st of r.counterStars ?? []) {
    const centre: V3 = [counterX(r, st.y, st.z), st.y, st.z];
    if (!inPart(ctx, centre)) continue;
    const pts: V3[] = [];
    for (let k = 0; k < 10; k += 1) {
      // From the top point, round to port (left as you look forward).
      const a = Math.PI / 2 + (k * Math.PI) / 5;
      const rr = k % 2 === 0 ? st.r : st.r * 0.4;
      const y = st.y + rr * Math.cos(a);
      const z = st.z + rr * Math.sin(a);
      pts.push([counterX(r, y, z) - 0.06, y, z]);
    }
    polygon(ctx.d.paint, pts, [-1, 0, 0], rgb(st.color));
  }
}

/** A sail's grid (cells along its head, down its height) per quality. */
const SAIL_GRID: Record<QualitySettings["detail"], [number, number]> = {
  0: [2, 2],
  1: [5, 4],
  2: [8, 6],
};

/** A sail's point at (u along its head, v down to its foot). */
function sailPoint(s: Sail, u: number, v: number): V3 {
  const lerp = (a: V3, b: V3, t: number): V3 => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
  const p = lerp(
    lerp(s.head[0], s.head[1], u),
    lerp(s.foot[0], s.foot[1], u),
    v
  );
  // A sail bellies most low in its middle (its head is on the yard); a
  // flag waves along its fly from the staff.
  const k = s.flag
    ? Math.sin(Math.PI * 1.5 * u) * Math.min(1, u * 4)
    : (Math.sin(Math.PI * u) * Math.sin(0.62 * Math.PI * v)) /
      Math.sin(0.62 * Math.PI);
  return add(p, scale(s.toward, s.belly * k));
}

/** The breaks along a flag's fly or hoist: its cross's edges added in. */
function sailBreaks(n: number, mid?: number, half?: number): number[] {
  const out = new Set<number>();
  for (let i = 0; i <= n; i += 1) out.add(i / n);
  if (mid !== undefined && half !== undefined) {
    out.add(Math.max(0, mid - half));
    out.add(Math.min(1, mid + half));
  }
  return [...out].sort((a, b) => a - b);
}

/**
 * A sail (`ShipRecipe.sails`) into `buf`: a grid bellied to leeward, both
 * sides; a flag's cross in cells of their own (sharp edges).
 */
function drawSail(buf: GeoBuffer, s: Sail, detail: QualitySettings["detail"]) {
  const [nu, nv] = SAIL_GRID[detail];
  const c = s.cross;
  // The cross's half width along each, as shares of the fly and the hoist.
  const flyLen = Math.hypot(...sub(s.head[1], s.head[0]));
  const hoistLen = Math.hypot(...sub(s.foot[0], s.head[0]));
  const hv = c ? c.width / 2 : 0;
  const hu = c ? (c.width * hoistLen) / Math.max(1e-6, flyLen) / 2 : 0;
  const us = sailBreaks(c ? Math.max(nu, 4) : nu, c?.u, c ? hu : undefined);
  const vs = sailBreaks(c ? Math.max(nv, 2) : nv, c?.v, c ? hv : undefined);
  const plain = rgb(s.color);
  const crossRgb = c ? rgb(c.color) : plain;
  const colourAt = (u: number, v: number): RGB =>
    c && (Math.abs(u - c.u) < hu || Math.abs(v - c.v) < hv) ? crossRgb : plain;
  // The face toward `toward`, then the other.
  const n0 = cross(
    sub(sailPoint(s, 0.6, 0.5), sailPoint(s, 0.4, 0.5)),
    sub(sailPoint(s, 0.5, 0.6), sailPoint(s, 0.5, 0.4))
  );
  const flip = dot(n0, s.toward) < 0;
  for (const side of [1, -1]) {
    const off = scale(s.toward, side * 0.01);
    if (!c) {
      const ids: number[][] = vs.map((v) =>
        us.map((u) => buf.vertex(add(sailPoint(s, u, v), off), plain))
      );
      for (let j = 0; j < vs.length - 1; j += 1)
        for (let i = 0; i < us.length - 1; i += 1) {
          const a = ids[j][i];
          const b = ids[j][i + 1];
          const d = ids[j + 1][i + 1];
          const e = ids[j + 1][i];
          if (side > 0 !== flip) {
            buf.tri(a, b, d);
            buf.tri(a, d, e);
          } else {
            buf.tri(a, d, b);
            buf.tri(a, e, d);
          }
        }
      continue;
    }
    for (let j = 0; j < vs.length - 1; j += 1)
      for (let i = 0; i < us.length - 1; i += 1) {
        const col = colourAt((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2);
        const corners: [V3, V3, V3, V3] = [
          add(sailPoint(s, us[i], vs[j]), off),
          add(sailPoint(s, us[i + 1], vs[j]), off),
          add(sailPoint(s, us[i + 1], vs[j + 1]), off),
          add(sailPoint(s, us[i], vs[j + 1]), off),
        ];
        quad(buf, corners, scale(s.toward, side), col);
      }
  }
}

/** A flat shape with a thickness (`ShipRecipe.prisms`) into `buf`. */
function drawPrism(buf: GeoBuffer, p: Prism): void {
  const n = cross(p.u, p.v);
  const at = (a: number, b: number, k: number): V3 => [
    p.o[0] + a * p.u[0] + b * p.v[0] + k * n[0],
    p.o[1] + a * p.u[1] + b * p.v[1] + k * n[1],
    p.o[2] + a * p.u[2] + b * p.v[2] + k * n[2],
  ];
  const col = rgb(p.color);
  const h = p.depth / 2;
  const contour = p.pts.map(([a, b]) => new Vector2(a, b));
  const ccw = !ShapeUtils.isClockWise(contour);
  const tris = ShapeUtils.triangulateShape(contour, []);
  for (const k of [h, -h]) {
    const ids = p.pts.map(([a, b]) => buf.vertex(at(a, b, k), col));
    for (const [a, b, c] of tris) {
      // Front (+n) counter-clockwise seen from +n; back the other way.
      if (k > 0 === ccw) buf.tri(ids[a], ids[b], ids[c]);
      else buf.tri(ids[a], ids[c], ids[b]);
    }
  }
  // Its edge: a quad per side, facing out of the outline.
  const m = p.pts.length;
  for (let i = 0; i < m; i += 1) {
    const [a0, b0] = p.pts[i];
    const [a1, b1] = p.pts[(i + 1) % m];
    const da = a1 - a0;
    const db = b1 - b0;
    // Outward in the plane: right of the edge for a counter-clockwise run.
    const oa = ccw ? db : -db;
    const ob = ccw ? -da : da;
    const out: V3 = [
      oa * p.u[0] + ob * p.v[0],
      oa * p.u[1] + ob * p.v[1],
      oa * p.u[2] + ob * p.v[2],
    ];
    quad(
      buf,
      [at(a0, b0, -h), at(a1, b1, -h), at(a1, b1, h), at(a0, b0, h)],
      out,
      col
    );
  }
}

/** A curved painted surface (`ShipRecipe.skins`) into `buf`. */
function drawSkin(buf: GeoBuffer, s: Omit<Skin, "color">, clean: RGB): void {
  const dirt = rgb(COLORS.grime);
  const colourAt = (i: number, j: number): RGB => {
    const g = s.grime?.[i]?.[j] ?? 0;
    return [0, 1, 2].map((k) => clean[k] + (dirt[k] - clean[k]) * g) as RGB;
  };
  const ids = s.rows.map((row, i) =>
    row.map((p, j) => buf.vertex(p, colourAt(i, j)))
  );
  for (let i = 0; i < ids.length - 1; i += 1)
    for (let j = 0; j < ids[i].length - 1; j += 1) {
      const a = ids[i][j];
      const b = ids[i][j + 1];
      const c = ids[i + 1][j + 1];
      const d = ids[i + 1][j];
      if (s.flip) {
        buf.tri(a, c, b);
        buf.tri(a, d, c);
      } else {
        buf.tri(a, b, c);
        buf.tri(a, c, d);
      }
    }
}

/**
 * A sailing ship's parts (the Vasa's): her sails and flags into the wooden
 * tail (rotted canvas: `setWoodGone`), her carvings (`prisms`) and painted
 * quads (`panels`) into the paint list.
 */
function buildSailingParts(ctx: Ctx): void {
  const { r, q } = ctx;
  for (const s of r.sails ?? []) {
    if ((s.lod ?? 0) > q.detail || !inPart(ctx, s.head[0])) continue;
    drawSail(ctx.d.wood, s, q.detail);
  }
  for (const p of r.prisms ?? []) {
    if ((p.lod ?? 0) > q.detail || !inPart(ctx, p.o)) continue;
    drawPrism(ctx.d.paint, p);
  }
  for (const s of r.skins ?? []) {
    if ((s.lod ?? 0) > q.detail || !inPart(ctx, s.rows[0][0])) continue;
    drawSkin(ctx.d.paint, s, rgb(s.color));
  }
  for (const pn of r.panels ?? []) {
    if ((pn.lod ?? 0) > q.detail || !inPart(ctx, pn.pts[0])) continue;
    quad(ctx.d.paint, pn.pts, pn.n, rgb(pn.color));
  }
}

/**
 * The counter's surface x at (y, z), by bisection near the stern. On the
 * centre line it is where the hull starts at that height (any breadth at
 * all), not the counter's tip below or above it.
 */
export function counterX(r: ShipRecipe, y: number, z: number): number {
  let lo = r.hull.xMin;
  let hi = r.hull.xMin + 30;
  const target = Math.max(Math.abs(y), 0.05);
  for (let i = 0; i < 30; i += 1) {
    const mid = (lo + hi) / 2;
    if (r.hull.halfBreadth(mid, z) >= target) hi = mid;
    else lo = mid;
  }
  return hi;
}

// ---------------------------------------------------------------------------
// Lines and instances.

function addLine(
  ctx: Ctx,
  a: V3,
  b: V3,
  hex: number,
  into: LineList = ctx.d.lines
): void {
  if (!inPart(ctx, a) || !inPart(ctx, b)) return;
  const c = rgb(hex);
  into.pos.push(a[0], a[2], -a[1], b[0], b[2], -b[1]);
  into.col.push(...c, ...c);
}

function buildLinesAndInstances(ctx: Ctx): void {
  const { r, q } = ctx;
  if (q.rails) {
    for (const run of r.rails) {
      const pts = run.points;
      for (let i = 0; i < pts.length - 1; i += 1)
        for (const hgt of [1.05, 0.55])
          addLine(
            ctx,
            add(pts[i], [0, 0, hgt]),
            add(pts[i + 1], [0, 0, hgt]),
            run.color ?? COLORS.rail
          );
    }
  }
  if (q.smallFittings) {
    for (const run of r.rails)
      for (const p of run.points) if (inPart(ctx, p)) ctx.d.posts.push(p);
    ctx.d.benches = r.benches.filter((b) => inPart(ctx, b.p));
    ctx.d.bollards = r.bollards.filter((b) => inPart(ctx, b.p));
  }
  if (r.fretwork) {
    // Every other post at low quality: the bays still run unbroken.
    const every = q.fretwork === "sparse" ? 2 : 1;
    ctx.d.fretPosts = r.fretwork.posts.filter(
      (f, i) => i % every === 0 && inPart(ctx, f.p)
    );
    ctx.d.fretBays = r.fretwork.bays.filter((b) =>
      inPart(ctx, scale(add(b.a, b.b), 0.5))
    );
  }
  if (q.vents) {
    ctx.d.vents = r.vents.filter((v) => inPart(ctx, v.p));
    ctx.d.drums = (r.drums ?? []).filter((v) => inPart(ctx, v.p));
  }
  if (q.rigging) {
    for (const w of r.wires)
      addLine(
        ctx,
        w.a,
        w.b,
        w.kind === "aerial" ? COLORS.rig : COLORS.rig,
        wireOfMast(r, w, ctx.apart) ? ctx.d.mastLines : ctx.d.lines
      );
  }
  const wooden = r.houses.filter((h) => h.wood);
  for (const l of r.lights) {
    if (!inPart(ctx, l.p)) continue;
    if (l.open) openPort(ctx, l);
    else if (wooden.some((h) => onHouse(h, l.p))) ctx.d.woodLights.push(l);
    else (l.kind === "porthole" ? ctx.d.portholes : ctx.d.windows).push(l);
  }
  r.funnels.forEach((f, i) => {
    if (inPart(ctx, [f.x, 0, f.baseZ])) ctx.d.funnels.push(i);
  });
  r.boats.forEach((b, i) => {
    if (inPart(ctx, [b.x, b.y, b.z])) ctx.d.boats.push(i);
  });
}

/** Wires of one funnel's guys as a line list (three.js frame). */
export function guyLines(wires: Wire[]): LineList {
  const c = rgb(COLORS.rig);
  const out: LineList = { pos: [], col: [] };
  for (const w of wires) {
    out.pos.push(w.a[0], w.a[2], -w.a[1], w.b[0], w.b[2], -w.b[1]);
    out.col.push(...c, ...c);
  }
  return out;
}

// ---------------------------------------------------------------------------

export function buildShipPart(
  r: ShipRecipe,
  part: ShipPart,
  breakX: number | null,
  quality: ModelQuality,
  /** Masts to leave out of the paint mesh (`mastGeometry` builds them). */
  apartMasts: readonly MastRecipe["id"][] = []
): ShipPartData {
  const q = QUALITY[quality];
  const d: ShipPartData = {
    part,
    hull: new GeoBuffer({ uv: true, uv1: true, extra: "aSheer" }),
    paint: new GeoBuffer({ color: true }),
    deck: new GeoBuffer({ color: true, uv: true }),
    bronze: new GeoBuffer(),
    decal: new GeoBuffer({ uv: true }),
    dazzle: new GeoBuffer({ color: true }),
    variant: new GeoBuffer({ color: true }),
    walkHidden: new GeoBuffer({ color: true }),
    wood: new GeoBuffer({ color: true }),
    woodDazzle: new GeoBuffer({ color: true }),
    woodLights: [],
    portholes: [],
    windows: [],
    vents: [],
    drums: [],
    benches: [],
    bollards: [],
    posts: [],
    fretPosts: [],
    fretBays: [],
    lines: { pos: [], col: [] },
    funnels: [],
    boats: [],
    masts: [],
    mastLines: { pos: [], col: [] },
    rig: [],
  };
  const ctx: Ctx = {
    r,
    part,
    breakX: part === "whole" ? null : breakX,
    q,
    cols: columnStations(r, q.colStep / (r.columnDensity ?? 1)),
    d,
    apart: apartMasts,
  };
  buildHull(ctx);
  buildSuperstructure(ctx);
  buildFittings(ctx);
  buildUnderwater(ctx);
  buildBells(ctx);
  buildCruiseParts(ctx);
  buildNames(ctx);
  buildCounterStars(ctx);
  buildSailingParts(ctx);
  buildLinesAndInstances(ctx);
  return d;
}

// ---------------------------------------------------------------------------
// The hinge (a bow that bends: `ShipRecipe.hinge`).

/** The triangles of `src` whose middles lie forward of x (or aft). */
function splitBuffer(src: GeoBuffer, x: number, fwd: boolean): GeoBuffer {
  const out = new GeoBuffer(src.opts);
  const map = new Map<number, number>();
  const { pos, col, uv, uv1, extra, idx } = src;
  const copy = (i: number): number => {
    let j = map.get(i);
    if (j !== undefined) return j;
    j = out.vertexCount;
    out.pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    if (src.opts.color)
      out.col.push(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]);
    if (src.opts.uv) out.uv.push(uv[i * 2], uv[i * 2 + 1]);
    if (src.opts.uv1) out.uv1.push(uv1[i * 2], uv1[i * 2 + 1]);
    if (src.opts.extra) out.extra.push(extra[i]);
    map.set(i, j);
    return j;
  };
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t];
    const b = idx[t + 1];
    const c = idx[t + 2];
    const mid = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3;
    if (mid > x !== fwd) continue;
    out.idx.push(copy(a), copy(b), copy(c));
  }
  return out;
}

/**
 * The whole ship's part data cut at x into what stays (aft) and the bow
 * that bends (forward): every triangle, light, fitting and line goes by
 * where its middle is. The bow keeps no funnels, boats or apart masts
 * (none stand forward of a hinge in the well deck).
 */
export function splitAtHinge(
  d: ShipPartData,
  x: number
): { aft: ShipPartData; fwd: ShipPartData } {
  const half = (fwd: boolean): ShipPartData => {
    const keep = (p: V3) => p[0] > x === fwd;
    const cut = (from: LineList): LineList => {
      const out: LineList = { pos: [], col: [] };
      for (let i = 0; i < from.pos.length; i += 6) {
        const mid = (from.pos[i] + from.pos[i + 3]) / 2;
        if (mid > x !== fwd) continue;
        out.pos.push(...from.pos.slice(i, i + 6));
        out.col.push(...from.col.slice(i, i + 6));
      }
      return out;
    };
    return {
      part: d.part,
      hull: splitBuffer(d.hull, x, fwd),
      paint: splitBuffer(d.paint, x, fwd),
      deck: splitBuffer(d.deck, x, fwd),
      bronze: splitBuffer(d.bronze, x, fwd),
      decal: splitBuffer(d.decal, x, fwd),
      dazzle: splitBuffer(d.dazzle, x, fwd),
      variant: splitBuffer(d.variant, x, fwd),
      walkHidden: splitBuffer(d.walkHidden, x, fwd),
      wood: splitBuffer(d.wood, x, fwd),
      woodDazzle: splitBuffer(d.woodDazzle, x, fwd),
      portholes: d.portholes.filter((l) => keep(l.p)),
      windows: d.windows.filter((l) => keep(l.p)),
      woodLights: d.woodLights.filter((l) => keep(l.p)),
      vents: d.vents.filter((v) => keep(v.p)),
      drums: d.drums.filter((v) => keep(v.p)),
      benches: d.benches.filter((v) => keep(v.p)),
      bollards: d.bollards.filter((v) => keep(v.p)),
      posts: d.posts.filter(keep),
      fretPosts: d.fretPosts.filter((f) => keep(f.p)),
      fretBays: d.fretBays.filter((b) => keep(scale(add(b.a, b.b), 0.5))),
      lines: cut(d.lines),
      funnels: fwd ? [] : d.funnels,
      boats: fwd ? [] : d.boats,
      masts: fwd ? [] : d.masts,
      mastLines: cut(d.mastLines),
      // (No recipe has both a hinge and movable rig parts: their runs of
      // vertices would not survive the cut.)
      rig: [],
    };
  };
  return { aft: half(false), fwd: half(true) };
}
