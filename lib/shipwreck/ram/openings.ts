import { buildHull, hullHalfBreadth, sectionAt } from "../sim/geometry";
import type { Compartment, Opening, ShipSpec } from "../ships/types";
import { BOW_STATIONS, type BowShape, bowOf, deckZsAt } from "./bow";
import {
  type HoleRow,
  type HoleSection,
  type RamBlow,
  type RamDamage,
  type RamTarget,
  YAW_GYRATION,
  innerHole,
  ramDamage,
} from "./energy";

/**
 * The holes a blow opens (ram mode, spec R9, R10), as `Opening`s the sim
 * floods by its own physics.
 *
 * The struck ship (`ramOpenings`, R9):
 * - The hole is the bow's swept footprint in her side (`ramDamage`): at
 *   each height, the stretch along her side the bow covered from first
 *   touching her there to the stop, sliding as it went in (the tear runs
 *   aft when she steams past the bow, forward when the bow slides faster
 *   along her than she goes). Clipped to her compartments' ends.
 * - Each compartment it crosses takes the part of the footprint inside its
 *   length (area, ends and heights from the footprint itself), as two
 *   openings: the part under her waterline and the part over it (the sim
 *   samples an opening at a few heights, and a tall opening would miss a
 *   thin strip under the water). Each at the middle of its stretch (kept
 *   0.5 m inside the room, as `crossover` keeps a moved hole), on the
 *   struck side.
 * - A wing room (`span`) on the struck side takes its stretch. The room
 *   inside it opens too only when the bow goes past the wing's inner
 *   wall: its part of the hole the bow cuts in that wall (`innerHole`; the
 *   wall is flat and upright, so no inset of her outer hull applies).
 * - Over her hull's top, where her upperworks stand in the blow
 *   (`ShipSpec.ramSideTopZ`: the American Heritage's deck 2 house), the
 *   hole is a third piece, into the upperworks box there (its own
 *   `halfBreadthM` is her side at those heights). Every other ship's side
 *   ends at her sheer, as before.
 * - A dent (`RamDamage.holed` false): no openings.
 *
 * The rammer (`crushOpenings`, R10): her bow crushed `reachM` aft of her
 * foremost point. Every compartment it reaches opens at the crush's front
 * (or at its after bulkhead, for a room the crush went right through):
 * from her bottom there to `CRUSH_TOP_M` over her waterline, its area her
 * hull's section there (the crushed bow is open to the sea), half on each
 * side (a wing room takes its own side's half). Her collision bulkhead
 * holds when the crush stops short of it. Openings smaller than
 * `MIN_OPENING_M2` are left out (a sliver of a room).
 */

/** How high over her waterline a crushed bow is open (m; spec R10). */
export const CRUSH_TOP_M = 2;
/** Smaller openings are left out (m²). */
export const MIN_OPENING_M2 = 0.01;
/** Heights sampled up a crushed section. */
const SECTION_SAMPLES = 64;

const hulls = new WeakMap<ShipSpec, ReturnType<typeof buildHull>>();
function hullOf(spec: ShipSpec): ReturnType<typeof buildHull> {
  let h = hulls.get(spec);
  if (!h) {
    h = buildHull(spec, BOW_STATIONS);
    hulls.set(spec, h);
  }
  return h;
}

/** Her side's top in the blow at x (`ShipSpec.ramSideTopZ`, else her
 *  sheer). */
function sideTopZ(spec: ShipSpec, x: number): number {
  return spec.ramSideTopZ ? spec.ramSideTopZ(x) : spec.sheerZ(x);
}

/** Her upperworks' box at x holding height z (one with an id: a box the
 *  sim can flood), or null. */
function boxAt(
  spec: ShipSpec,
  x: number,
  z: number
): ShipSpec["superstructure"][number] | null {
  for (const b of spec.superstructure) {
    if (!b.id || x < b.fromX || x > b.toX) continue;
    const base = b.baseZ ?? spec.sheerZ(x);
    if (z >= base && z <= b.topZ) return b;
  }
  return null;
}

/** The struck ship at the hit, for `ramDamage`. */
export function ramTargetAt(
  spec: ShipSpec,
  hitX: number,
  speedMs: number,
  pinned?: boolean
): RamTarget {
  const sheer = sideTopZ(spec, hitX);
  const hull = hullOf(spec);
  const hullTop = sectionAt(hull, hitX).zt;
  // Over her hull's top (`ramSideTopZ` only): her upperworks' walls.
  const side = (z: number) => {
    const hb = hullHalfBreadth(hull, hitX, z);
    if (hb > 0 || !spec.ramSideTopZ || z <= hullTop) return hb;
    const box = boxAt(spec, hitX, z);
    return box ? (box.halfBreadthM ?? hullHalfBreadth(hull, hitX, hullTop)) : 0;
  };
  let outer = 0;
  for (let k = 0; k <= SECTION_SAMPLES; k += 1)
    outer = Math.max(outer, side((sheer * k) / SECTION_SAMPLES));
  return {
    massT: spec.displacementT,
    draughtM: spec.draught,
    sheerZ: sheer,
    halfBreadthM: outer,
    sideHalfBreadth: side,
    deckZs: deckZsAt(spec, hitX).filter((z) => z >= 0 && z <= sheer + 0.01),
    speedMs,
    yawArmM: hitX - spec.lcg,
    yawGyrationM: YAW_GYRATION * spec.lbp,
    ...(spec.ramHull ? { weakHull: spec.ramHull } : {}),
    ...(pinned ? { pinned } : {}),
  };
}

export interface RamHit {
  /** Where the bow strikes (her ship-frame x). */
  hitX: number;
  side: "port" | "starboard";
  /** The rammer's speed and angle. */
  blow: RamBlow;
  /** Her own speed at the blow (m/s). */
  targetSpeedMs: number;
  /** A wharf on her far side pins her (`RamTarget.pinned`). Missing:
   *  free. */
  pinned?: boolean;
}

export interface RamResult {
  damage: RamDamage;
  openings: Opening[];
}

/** Her main room at x (no span, or the centre one). */
function isMain(c: Compartment): boolean {
  return !c.span || c.span.side === "centre";
}

/** A room a piece of hole opens into: a compartment, or (over her hull's
 *  top, `ramSideTopZ`) an upperworks box. */
interface Room {
  id: string;
  fromX: number;
  toX: number;
}

interface Piece {
  comp: Room;
  from: number;
  to: number;
  area: number;
  zLow: number;
  zHigh: number;
}

/** Adds a stretch of hole to a room's piece (one per room and side of
 *  her waterline, `key`). */
function addPiece(
  pieces: Map<string, Piece>,
  key: string,
  comp: Room,
  from: number,
  to: number,
  area: number,
  zLow: number,
  zHigh: number
): void {
  const p = pieces.get(key);
  if (!p) {
    pieces.set(key, { comp, from, to, area, zLow, zHigh });
    return;
  }
  p.from = Math.min(p.from, from);
  p.to = Math.max(p.to, to);
  p.area += area;
  p.zLow = Math.min(p.zLow, zLow);
  p.zHigh = Math.max(p.zHigh, zHigh);
}

function toOpening(p: Piece, side: "port" | "starboard"): Opening {
  const c = p.comp;
  const mid = (p.from + p.to) / 2;
  const x =
    c.toX - c.fromX > 1
      ? Math.min(c.toX - 0.5, Math.max(c.fromX + 0.5, mid))
      : (c.fromX + c.toX) / 2;
  return {
    compartmentId: c.id,
    areaM2: p.area,
    zLow: p.zLow,
    zHigh: p.zHigh,
    x,
    side,
  };
}

/** A hole's area, extent and heights inside [xa, xb] of her (ship
 *  frame) and between heights zA and zB over her keel, its rows put at
 *  the hit. */
function overlap(
  rows: readonly HoleRow[],
  hitX: number,
  xa: number,
  xb: number,
  zA: number,
  zB: number
): { area: number; from: number; to: number; zLow: number; zHigh: number } {
  const out = {
    area: 0,
    from: Infinity,
    to: -Infinity,
    zLow: Infinity,
    zHigh: -Infinity,
  };
  for (const r of rows) {
    const a = Math.max(xa, hitX + r.fromM);
    const b = Math.min(xb, hitX + r.toM);
    const zl = Math.max(zA, r.zLow);
    const zh = Math.min(zB, r.zHigh);
    if (b <= a || zh <= zl) continue;
    out.area += (b - a) * (zh - zl);
    out.from = Math.min(out.from, a);
    out.to = Math.max(out.to, b);
    out.zLow = Math.min(out.zLow, zl);
    out.zHigh = Math.max(out.zHigh, zh);
  }
  return out;
}

/** The struck ship's holes from a bow's blow (header, R9). */
export function ramOpenings(
  target: ShipSpec,
  bow: BowShape,
  hit: RamHit
): RamResult {
  const tg = ramTargetAt(target, hit.hitX, hit.targetSpeedMs, hit.pinned);
  const damage = ramDamage(bow, tg, hit.blow);
  if (!damage.holed) return { damage, openings: [] };
  const { hole } = damage;
  const comps = target.compartments;
  const lo = Math.max(
    Math.min(...comps.map((c) => c.fromX)),
    hit.hitX + hole.fromM
  );
  const hi = Math.min(
    Math.max(...comps.map((c) => c.toX)),
    hit.hitX + hole.toM
  );
  if (hi <= lo) return { damage, openings: [] };
  const cuts = [lo, hi];
  for (const c of comps) {
    if (c.fromX > lo && c.fromX < hi) cuts.push(c.fromX);
    if (c.toX > lo && c.toX < hi) cuts.push(c.toX);
  }
  const xs = [...new Set(cuts)].sort((p, q) => p - q);
  // The hole each wing's inner wall takes (by the wing's breadth).
  const inner = new Map<number, HoleSection>();
  const innerFor = (spanY: number): HoleSection => {
    let h = inner.get(spanY);
    if (!h) {
      h = innerHole(bow, tg, hit.blow, damage, tg.halfBreadthM - spanY);
      inner.set(spanY, h);
    }
    return h;
  };
  const pieces = new Map<string, Piece>();
  // Under her waterline and over it, each its own opening: the sim
  // samples an opening at a few heights, and a tall one would miss a thin
  // strip under the water.
  // Over her hull's top (her upperworks in the blow, `ramSideTopZ`):
  // the box there takes it.
  const T = target.draught;
  const hull = hullOf(target);
  const add = (
    comp: Compartment,
    rows: readonly HoleRow[],
    xa: number,
    xb: number
  ) => {
    const top = target.ramSideTopZ
      ? sectionAt(hull, (xa + xb) / 2).zt
      : Infinity;
    const bands = [
      ["under", -Infinity, T],
      ["over", T, top],
      ["upper", top, Infinity],
    ] as const;
    for (const [band, zA, zB] of bands) {
      const o = overlap(rows, hit.hitX, xa, xb, zA, zB);
      if (o.area <= 0) continue;
      const box =
        band === "upper"
          ? boxAt(target, (o.from + o.to) / 2, (o.zLow + o.zHigh) / 2)
          : null;
      const room: Room = box
        ? { id: box.id!, fromX: box.fromX, toX: box.toX }
        : comp;
      addPiece(
        pieces,
        `${room.id}|${band}`,
        room,
        o.from,
        o.to,
        o.area,
        o.zLow,
        o.zHigh
      );
    }
  };
  for (let i = 0; i < xs.length - 1; i += 1) {
    const from = xs[i];
    const to = xs[i + 1];
    const m = (from + to) / 2;
    const inside = comps.filter((c) => c.fromX <= m && m < c.toX);
    const wing = inside.find((c) => c.span?.side === hit.side);
    const main = inside.find(isMain);
    if (wing) {
      add(wing, hole.rows, from, to);
      if (main && wing.span) add(main, innerFor(wing.span.y).rows, from, to);
    } else {
      const room = main ?? inside[0];
      if (room) add(room, hole.rows, from, to);
    }
  }
  const openings = [...pieces.values()]
    .filter((p) => p.area >= MIN_OPENING_M2)
    .sort((p, q) => p.comp.fromX - q.comp.fromX)
    .map((p) => toOpening(p, hit.side));
  return { damage, openings };
}

/** Her hull's section area (m²) at x from her bottom to `topZ`, and its
 *  bottom (m over the keel). */
function sectionArea(
  spec: ShipSpec,
  x: number,
  topZ: number
): { area: number; zLow: number } {
  const hull = hullOf(spec);
  const zb = sectionAt(hull, x).zb;
  if (topZ <= zb) return { area: 0, zLow: zb };
  const dz = (topZ - zb) / SECTION_SAMPLES;
  let area = 0;
  let zLow = Infinity;
  for (let k = 0; k < SECTION_SAMPLES; k += 1) {
    const z = zb + (k + 0.5) * dz;
    const w = 2 * hullHalfBreadth(hull, x, z);
    if (w <= 0) continue;
    area += w * dz;
    zLow = Math.min(zLow, z - dz / 2);
  }
  return { area, zLow: Number.isFinite(zLow) ? zLow : zb };
}

/** The rammer's crushed bow's openings (header, R10). */
export function crushOpenings(spec: ShipSpec, reachM: number): Opening[] {
  if (!(reachM > 0)) return [];
  const { stemX } = bowOf(spec);
  const front = stemX - reachM;
  const topZ = spec.draught + CRUSH_TOP_M;
  const out: Opening[] = [];
  for (const c of spec.compartments) {
    if (c.toX <= front || c.fromX >= stemX) continue;
    const at = Math.max(c.fromX, front);
    const { area, zLow } = sectionArea(spec, at, topZ);
    if (area < 2 * MIN_OPENING_M2) continue;
    const sides: ("port" | "starboard")[] = isMain(c)
      ? (["port", "starboard"] as const).filter(
          (sd) =>
            !spec.compartments.some(
              (w) => w.span?.side === sd && w.fromX < c.toX && c.fromX < w.toX
            )
        )
      : [c.span!.side as "port" | "starboard"];
    const x =
      c.toX - c.fromX > 1
        ? Math.min(c.toX - 0.5, Math.max(c.fromX + 0.5, at))
        : (c.fromX + c.toX) / 2;
    for (const side of sides)
      out.push({
        compartmentId: c.id,
        areaM2: area / 2,
        zLow,
        zHigh: topZ,
        x,
        side,
      });
  }
  return out;
}
