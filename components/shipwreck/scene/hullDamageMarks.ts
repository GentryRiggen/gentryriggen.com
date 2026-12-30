import { isGiant } from "@/lib/shipwreck/ships/names";
import type { Opening, ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  buildHull,
  hullHalfBreadth,
  sectionAt,
  type HullModel,
} from "@/lib/shipwreck/sim/geometry";
import type { BodyPose } from "@/lib/shipwreck/sim/track";
import { earthZ } from "@/lib/shipwreck/xray";

/**
 * Visible damage on a giant's hull (Seas upgrades R5): the Icon, Legend
 * and Wonder of the Seas (`ShipSpec.noWreck`) play other ships' stories,
 * whose holes mostly land in a 6 m side tank and flood it quietly (honest
 * physics: the sim README's Icon section). So a kid sees what happened,
 * each opening of the run is drawn on her side where the sim put it, from
 * its own time on:
 *
 * - `hullDamageOf`: the list, built once per run from its openings (empty
 *   for every other ship, so no other ship's look changes). An iceberg's,
 *   a rock's or a shoal's seam is a long thin scrape; a torpedo's, mine's,
 *   bomb's or wave's a ragged round hole; a ram's a tall crumpled dent.
 *   Openings in one room on one side within `MERGE_M` and a second of each
 *   other are one mark (the bomb's blast is several holes in one place).
 *   A fire opens no hull (her side doors were open): none.
 * - `shownDamageCount`: how many are on her at the shown time (the list is
 *   in time order, so a draw count is enough).
 *
 * The water pouring in at the holes is `damageFx/holeJets.ts` (every
 * ship, by the sim's own inflow at each hole).
 */

export type DamageKind = "scrape" | "hole" | "dent";

export interface HullDamage {
  kind: DamageKind;
  /** Shown seconds when it opens (the opening's `t`). */
  t: number;
  side: "port" | "starboard";
  /** Its middle on her side, ship frame (m; y + to port, z over the keel). */
  x: number;
  y: number;
  z: number;
  /** Along her (m) and up her side (m). */
  lengthM: number;
  heightM: number;
  /** The opening's own height range (m over the keel). */
  zLow: number;
  zHigh: number;
  /** Total open area (m²). */
  areaM2: number;
  /** Index into `spec.compartments`, or −1 (a superstructure box). */
  room: number;
  /** Index into `spec.superstructure`, or −1 (a hull room). */
  box: number;
  /** How it is laid on her: flat pieces along her side (one on a box). */
  pieces: DamagePiece[];
}

/** One flat piece of a mark on her side (ship frame). */
export interface DamagePiece {
  x: number;
  y: number;
  z: number;
  lengthM: number;
  heightM: number;
  /** Her side's turn there (dy/dx, ship y: + to port): the piece's yaw. */
  dydx: number;
  /** Her side's flare there (d half-breadth / dz): the piece's lean. */
  slope: number;
}

/**
 * Whether her runs draw their holes on her (the giants with no wreck of
 * their own: the Icon, Legend and Wonder of the Seas). The Storstad and the
 * Atlantic Asphalt have no wreck either, but their stories are other
 * ships' and their looks stay as they are.
 */
export function showsHullDamage(
  spec: Pick<ShipSpec, "noWreck" | "displacementT">
): boolean {
  return !!spec.noWreck && isGiant(spec);
}

/** What each story's cause leaves on her side (none: a fire, a car fire
 *  or adrift;
 *  the ice's squeeze opens her seams in a row, as a scrape does). */
export function damageKindOf(cause: ShipSpec["cause"]): DamageKind | null {
  switch (cause) {
    case "iceberg":
    case "rocks":
    case "storm":
    case "crushed":
      return "scrape";
    case "torpedo":
    case "mine":
    case "bomb":
    case "wave":
    case "airstrike":
      return "hole";
    case "collision":
      return "dent";
    case "fire":
    case "adrift":
    case "gust":
    // The sandbar: her seams open under the water, on her own model.
    case "sandbar":
    // The snag: the tree and her torn planks are her own (`arabia/`).
    case "snag":
    // The car fire (the Felicity Ace): her plating gave way under the
    // water, fire-weakened, not torn by anything.
    case "carfire":
    // The $1 Yacht: her leaks are far under the water, and small.
    case "leaky":
    // The hot day: soggy, not torn.
    case "melt":
      return null;
  }
}

/** Openings this close along her (m), in one room, one side, are one mark. */
export const MERGE_M = 3;
/** A dent's top over her waterline at least (m). */
export const DENT_OVER_WATER_M = 4;
/** The steepest lean a piece takes (d half-breadth / dz): on her bilge or
 *  a stern counter a mark leaning further would be seen edge on. */
export const MAX_LEAN = 1.2;
/** The tallest band of a dent (m): it follows her flare up her side. */
export const BAND_M = 3;
/** The longest flat piece of a mark (m): longer ones follow her curve. */
export const PIECE_M = 8;
/** A scrape's reach past the last hole of its seam, each end (m). */
export const SCRAPE_END_M = 4;
/** Most marks drawn. */
export const MAX_DAMAGE = 48;
/** Most pieces drawn for all marks together (two instances each). */
export const MAX_PIECES = 256;
/** The mark stands this far off her plating (m): never inside it. */
export const DAMAGE_STANDOFF_M = 0.12;

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

interface Group {
  room: number;
  box: number;
  side: "port" | "starboard";
  t: number;
  x: number;
  areaM2: number;
  zLow: number;
  zHigh: number;
}

/**
 * The marks on her side for a run's openings, in time order. Empty unless
 * she is a giant with no wreck of her own (`showsHullDamage`).
 */
export function hullDamageOf(
  spec: ShipSpec,
  openings: readonly Opening[],
  hull: HullModel = buildHull(spec)
): HullDamage[] {
  if (!showsHullDamage(spec)) return [];
  const kind = damageKindOf(spec.cause);
  if (kind === null) return [];
  const groups: Group[] = [];
  for (const o of openings) {
    const room = spec.compartments.findIndex((c) => c.id === o.compartmentId);
    const box =
      room >= 0
        ? -1
        : spec.superstructure.findIndex((b) => b.id === o.compartmentId);
    if (room < 0 && box < 0) continue;
    const t = o.t ?? 0;
    const area = Math.max(0, o.areaM2);
    const same = groups.find(
      (g) =>
        g.room === room &&
        g.box === box &&
        g.side === o.side &&
        Math.abs(g.x - o.x) < MERGE_M
    );
    if (same) {
      // (A hole torn wider a moment later is one mark from the first.)
      same.t = Math.min(same.t, t);
      const total = same.areaM2 + area;
      if (total > 0) same.x = (same.x * same.areaM2 + o.x * area) / total;
      same.areaM2 = total;
      same.zLow = Math.min(same.zLow, o.zLow);
      same.zHigh = Math.max(same.zHigh, o.zHigh);
      continue;
    }
    groups.push({
      room,
      box,
      side: o.side,
      t,
      x: o.x,
      areaM2: area,
      zLow: o.zLow,
      zHigh: o.zHigh,
    });
  }
  // A scrape runs halfway to the marks either side of it on her side
  // (the iceberg's holes along her are one long seam, as the real one).
  const out = groups.map((g) => {
    if (kind !== "scrape") return placeDamage(spec, hull, kind, g, 0, 0);
    let aft = Infinity;
    let fwd = Infinity;
    for (const o of groups) {
      if (o === g || o.side !== g.side) continue;
      if (o.x < g.x) aft = Math.min(aft, (g.x - o.x) / 2);
      else if (o.x > g.x) fwd = Math.min(fwd, (o.x - g.x) / 2);
    }
    const end = SCRAPE_END_M;
    return placeDamage(
      spec,
      hull,
      kind,
      g,
      Number.isFinite(aft) ? clamp(aft, 1, 15) : end,
      Number.isFinite(fwd) ? clamp(fwd, 1, 15) : end
    );
  });
  out.sort((a, b) => a.t - b.t);
  return out.slice(0, MAX_DAMAGE);
}

function placeDamage(
  spec: ShipSpec,
  hull: HullModel,
  kind: DamageKind,
  g: Group,
  aft: number,
  fwd: number
): HullDamage {
  const sign = g.side === "port" ? 1 : -1;
  // A scrape's middle: between its two ends along the seam.
  const x = clamp(
    kind === "scrape" ? g.x + (fwd - aft) / 2 : g.x,
    hull.xMin + 1,
    hull.xMax - 1
  );
  const sec = sectionAt(hull, x);
  // A hull room's mark stays on her hull (a ram's hole reaching over her
  // deck edge is drawn to it); a box's on the box's side.
  const boxSpec = g.box >= 0 ? spec.superstructure[g.box] : null;
  const hullTop = Math.min(sec.zt, spec.sheerZ(x));
  const zFloor = boxSpec ? hullTop : sec.zb + 0.3;
  const zTop = boxSpec ? boxSpec.topZ : hullTop;
  const zLo = clamp(g.zLow, zFloor, zTop);
  // A ram's bow crumples her side from over the sea down to the hole it
  // opened (the rammer's stem stands over the water): a dent reaches at
  // least `DENT_OVER_WATER_M` over her waterline.
  const zHi = clamp(
    kind === "dent"
      ? Math.max(g.zHigh, spec.draught + DENT_OVER_WATER_M)
      : g.zHigh,
    zLo,
    zTop
  );
  const root = Math.sqrt(Math.max(0, g.areaM2));
  let lengthM: number;
  let heightM: number;
  if (kind === "scrape") {
    // Long and thin: along the seam, as tall as its area allows.
    lengthM = Math.max(6, aft + fwd);
    heightM = clamp(0.6 + g.areaM2, 0.6, 2);
  } else if (kind === "hole") {
    lengthM = clamp(root * 1.15, 0.8, 14);
    heightM = lengthM;
  } else {
    // A crumpled dent, wider than the hole torn in it.
    lengthM = clamp(root * 2.5, 5, 18);
    heightM = clamp(zHi - zLo, 1.5, 18);
  }
  // Its middle: the middle of the opening's height range, kept on her side.
  const z = clamp((zLo + zHi) / 2, zFloor + heightM * 0.25, zTop);
  const pieces: DamagePiece[] = [];
  if (boxSpec) {
    const deck = hullHalfBreadth(hull, x, hullTop);
    const half = Math.min(
      deck + (boxSpec.overhangM ?? 0),
      boxSpec.halfBreadthM ?? Infinity
    );
    pieces.push({
      x,
      y: sign * (half + DAMAGE_STANDOFF_M),
      z,
      lengthM,
      heightM,
      dydx: 0,
      slope: 0,
    });
  } else {
    // Along her curving side in pieces no longer than `PIECE_M` (and, a
    // tall dent, up it in bands no taller than `BAND_M`), each laid on her
    // plating where it is: her flare, and her waterline's turn toward the
    // ends.
    const n = Math.max(1, Math.ceil(lengthM / PIECE_M));
    const each = lengthM / n;
    const bands =
      kind === "dent" ? Math.max(1, Math.ceil(heightM / BAND_M)) : 1;
    const tall = heightM / bands;
    for (let k = 0; k < n; k += 1) {
      const px = x - lengthM / 2 + each * (k + 0.5);
      if (px <= hull.xMin + 0.5 || px >= hull.xMax - 0.5) continue;
      const s = sectionAt(hull, px);
      for (let b = 0; b < bands; b += 1) {
        const pz = bands === 1 ? z : z - heightM / 2 + tall * (b + 0.5);
        const half = hullHalfBreadth(hull, px, pz);
        if (half <= 0.5) continue;
        const dz = Math.min(1, Math.max(0.2, tall / 2));
        const lo = hullHalfBreadth(hull, px, clamp(pz - dz, s.zb, s.zt));
        const hi = hullHalfBreadth(hull, px, clamp(pz + dz, s.zb, s.zt));
        const aftHb = hullHalfBreadth(hull, Math.max(hull.xMin, px - 1), pz);
        const fwdHb = hullHalfBreadth(hull, Math.min(hull.xMax, px + 1), pz);
        pieces.push({
          x: px,
          y: sign * (half + DAMAGE_STANDOFF_M),
          z: pz,
          lengthM: each,
          // (Bands overlap a little: one crumple, no gaps.)
          heightM: bands === 1 ? heightM : tall * 1.3,
          dydx: clamp((sign * (fwdHb - aftHb)) / 2, -2, 2),
          slope: clamp((hi - lo) / (2 * dz), -MAX_LEAN, MAX_LEAN),
        });
      }
    }
  }
  const mid = pieces[Math.floor(pieces.length / 2)];
  return {
    kind,
    t: g.t,
    side: g.side,
    x,
    y: mid ? mid.y : sign * DAMAGE_STANDOFF_M,
    z,
    lengthM,
    heightM,
    zLow: g.zLow,
    zHigh: g.zHigh,
    areaM2: g.areaM2,
    room: g.room,
    box: g.box,
    pieces,
  };
}

/** How many marks (of a list in time order) are on her at shown `t`. */
export function shownDamageCount(
  damage: readonly HullDamage[],
  t: number
): number {
  let n = 0;
  while (n < damage.length && damage[n].t <= t) n += 1;
  return n;
}

/** A mark this far under the sea or deeper is not seen from over it (m). */
export const UNSEEN_UNDER_M = 0.3;

/**
 * Whether any of the first `shown` marks reaches over the sea under `pose`
 * (a piece's top above −`UNSEEN_UNDER_M`): from over the sea, marks all
 * under it are not seen (its surface is a mirror), so they need no draw.
 */
export function anyOverSea(
  damage: readonly HullDamage[],
  shown: number,
  pose: BodyPose
): boolean {
  for (let i = 0; i < shown && i < damage.length; i += 1) {
    const pieces = damage[i].pieces;
    for (let k = 0; k < pieces.length; k += 1) {
      const p = pieces[k];
      if (earthZ(pose, p.x, p.y, p.z + p.heightM / 2) > -UNSEEN_UNDER_M)
        return true;
    }
  }
  return false;
}
