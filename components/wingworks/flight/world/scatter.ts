// Where each island's decorations stand: woods, lone trees, palms on the
// beaches, boulders, farms, orchards and hamlets. Decoration only (nothing
// here collides); the world's own landmarks stay where lib/wingworks puts
// them. Deterministic: the islands look the same every flight.
import {
  runwayFrame,
  type AirportId,
  type Landmark,
  type Runway,
  type World,
} from "@/lib/wingworks/world/world";
import { ISLANDS, islandReach, WORLD } from "@/lib/wingworks/world/archipelago";
import { HANGAR_POS } from "@/lib/wingworks/world/home";
import type { IslandDef } from "@/lib/wingworks/world/island";
import { hash } from "../../look/hash";
import { CELL, cellOf, snap } from "./lattice";

/** Smooth value noise, 0..1, about `scale` metres across a bump. */
export function noise(x: number, z: number, scale: number): number {
  const fx = x / scale;
  const fz = z / scale;
  const ix = Math.floor(fx);
  const iz = Math.floor(fz);
  const tx = fx - ix;
  const tz = fz - iz;
  const sx = tx * tx * (3 - 2 * tx);
  const sz = tz * tz * (3 - 2 * tz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

const TAU = Math.PI * 2;

/**
 * How each island is dressed, past its shape: its own hashes, how high its
 * beach goes, how rocky its coast is, how its trees grow and where its
 * houses stand. Home's numbers are 0.3.0's, so home looks as it did.
 */
export interface IslandLook {
  id: AirportId;
  /** Offset into the hashes, so each island's scatter is its own. */
  seed: number;
  /** The top of the beach, m: sand below, grass above. */
  sand: number;
  /** The coast is rock where its angular noise passes this (higher: less). */
  rockyFrom: number;
  /** The landmark whose point of the coast is always rock, if any. */
  point: Landmark["kind"] | null;
  /** How thickly palms line the beaches (home 1). */
  palms: number;
  /** Of the trees inland, the share that are palms. */
  inlandPalms: number;
  /** Pines grow from about this high, m. */
  pinesFrom: number;
  /** No trees above this, m. */
  treeLine: number;
  /** No trees steeper than this (the ground's gradient). */
  treeSlope: number;
  /** Bare rock where it is steeper than this (1 - the face normal's y). */
  steepFrom: number;
  /** Bare pale rock from this high, m. */
  rockTop: number;
  /** Clusters of houses: centre, how many, how far round. */
  hamlets: { x: number; z: number; n: number; r: number }[];
}

export const LOOKS: Record<AirportId, IslandLook> = {
  home: {
    id: "home",
    seed: 0,
    sand: 3.2,
    rockyFrom: 0.72,
    point: "lighthouse",
    palms: 1,
    inlandPalms: 0,
    pinesFrom: 48,
    treeLine: 118,
    treeSlope: 0.85,
    steepFrom: 0.13,
    rockTop: 112,
    hamlets: [{ x: -520, z: -40, n: 9, r: 34 }],
  },
  // Low and sandy: wide beaches, palms everywhere, a reef of rock where
  // the wreck lies, a few beach houses by the airport.
  palm: {
    id: "palm",
    seed: 37.1,
    sand: 5.6,
    rockyFrom: 0.86,
    point: "wreck",
    palms: 1.8,
    inlandPalms: 0.75,
    pinesFrom: 999,
    treeLine: 118,
    treeSlope: 0.85,
    steepFrom: 0.13,
    rockTop: 112,
    hamlets: [{ x: 2215, z: -1030, n: 4, r: 22 }],
  },
  // Gentle and green: orchards in rows, a farm, a windmill on the hill.
  orchard: {
    id: "orchard",
    seed: 71.3,
    sand: 3.2,
    rockyFrom: 0.74,
    point: null,
    palms: 0.7,
    inlandPalms: 0,
    pinesFrom: 999,
    treeLine: 118,
    treeSlope: 0.85,
    steepFrom: 0.13,
    rockTop: 112,
    hamlets: [{ x: 470, z: 2450, n: 5, r: 26 }],
  },
  // Steep and wooded: pines up the ridge, rock along much of the coast.
  ridge: {
    id: "ridge",
    seed: 113.9,
    sand: 3.2,
    rockyFrom: 0.6,
    point: null,
    palms: 0.6,
    inlandPalms: 0,
    pinesFrom: 26,
    treeLine: 158,
    treeSlope: 1.4,
    steepFrom: 0.29,
    rockTop: 152,
    hamlets: [{ x: -2420, z: -1830, n: 4, r: 24 }],
  },
};

/**
 * Everything the scatter knows of one island: its shape and look, the
 * square it is drawn over, and (made on first use) its shore table.
 */
interface Isle {
  def: IslandDef;
  look: IslandLook;
  reach: { cx: number; cz: number; half: number };
  /** Its landmark's angle round it, whose point is always rock. */
  pointAngle: number | null;
  shore: Float32Array | null;
}

const ISLES: Isle[] = ISLANDS.map((def) => {
  const look = LOOKS[def.id];
  const reach = islandReach(def);
  const l = look.point
    ? WORLD.landmarks.find((m) => m.kind === look.point)
    : undefined;
  return {
    def,
    look,
    reach,
    pointAngle: l
      ? Math.atan2(l.pos.z - def.centre.z, l.pos.x - def.centre.x)
      : null,
    shore: null,
  };
});

function isleById(id: AirportId): Isle {
  const i = ISLES.find((x) => x.def.id === id);
  if (!i) throw new Error(`wingworks: no island ${id}`);
  return i;
}

/** The island whose square (x, z) is in, else the nearest. */
function isleAt(x: number, z: number): Isle {
  let best = ISLES[0];
  let bestK = Infinity;
  for (const i of ISLES) {
    const k = Math.max(
      Math.abs(x - i.reach.cx) / i.reach.half,
      Math.abs(z - i.reach.cz) / i.reach.half
    );
    if (k <= 1) return i;
    if (k < bestK) {
      bestK = k;
      best = i;
    }
  }
  return best;
}

/** The look of the island at (x, z). */
export function lookAt(x: number, z: number): IslandLook {
  return isleAt(x, z).look;
}

/** Shore radii round each island's centre, one every half degree. */
const SHORE_STEPS = 720;

/** Where an island's land meets the sea along each angle, m. */
function shoreRadii(isle: Isle): Float32Array {
  if (isle.shore) return isle.shore;
  const { x: cx, z: cz } = isle.def.centre;
  const t = new Float32Array(SHORE_STEPS);
  for (let i = 0; i < SHORE_STEPS; i++) {
    const c = Math.cos((i / SHORE_STEPS) * TAU);
    const s = Math.sin((i / SHORE_STEPS) * TAU);
    let lo = isle.reach.half;
    while (lo > 0 && WORLD.heightAt(cx + lo * c, cz + lo * s) <= 0) lo -= 10;
    let hi = lo + 10;
    for (let k = 0; k < 12; k++) {
      const mid = (lo + hi) / 2;
      if (WORLD.heightAt(cx + mid * c, cz + mid * s) > 0) lo = mid;
      else hi = mid;
    }
    t[i] = lo;
  }
  isle.shore = t;
  return t;
}

function shoreRadius(isle: Isle, a: number): number {
  const t = shoreRadii(isle);
  const f = ((((a / TAU) % 1) + 1) % 1) * SHORE_STEPS;
  const i = Math.floor(f);
  const r0 = t[i % SHORE_STEPS];
  return r0 + (t[(i + 1) % SHORE_STEPS] - r0) * (f - i);
}

/** Knots of the angular noise that picks the rocky stretches. */
const COAST_KNOTS = 11;

/** 0..1 round an island's coast: high along its rocky stretches. */
function rockyCoast(isle: Isle, a: number): number {
  const seed = 61.3 + isle.look.seed;
  const f = ((((a / TAU) % 1) + 1) % 1) * COAST_KNOTS;
  const i = Math.floor(f);
  const t = f - i;
  const s = t * t * (3 - 2 * t);
  const v0 = hash(i % COAST_KNOTS, seed);
  const v = v0 + (hash((i + 1) % COAST_KNOTS, seed) - v0) * s;
  const stretch = Math.min(1, Math.max(0, (v - isle.look.rockyFrom) / 0.12));
  if (isle.pointAngle === null) return stretch;
  let da = Math.abs(a - isle.pointAngle) % TAU;
  if (da > Math.PI) da = TAU - da;
  return Math.max(stretch, Math.exp(-((da / 0.17) ** 2)));
}

/**
 * 0..1: how much of a rocky headland this is. High along a few stretches of
 * each island's coast (always the point its landmark stands on, where that
 * is on the coast: home's lighthouse, Palm Key's reef by the wreck), from
 * the water up to a ragged edge some 20 to 50 m inland, and 0 further in,
 * where the beaches and meadows are.
 */
export function headland(x: number, z: number): number {
  const isle = isleAt(x, z);
  const dx = x - isle.def.centre.x;
  const dz = z - isle.def.centre.z;
  const a = Math.atan2(dz, dx);
  const coast = rockyCoast(isle, a);
  if (coast <= 0) return 0;
  const inland = shoreRadius(isle, a) - Math.hypot(dx, dz);
  const edge = 18 + noise(x + 77, z - 13, 38) * 24;
  const fade = 1 - (inland - edge) / 20;
  return coast * Math.min(1, Math.max(0, fade));
}

/** 0..1: how wooded the land is here (before height and slope). */
export function woodiness(x: number, z: number): number {
  return noise(x + 900, z + 400, 210) * 0.7 + noise(x - 200, z + 50, 70) * 0.3;
}

export type TreeKind = "round" | "pine" | "palm";

export interface Prop {
  x: number;
  y: number;
  z: number;
  /** Size multiple. */
  s: number;
  /** Turn about y, radians. */
  rot: number;
  /** 0..1, for colour. */
  tint: number;
}

export interface Building extends Prop {
  kind: "house" | "barn" | "silo" | "shed";
}

/** A patchwork of crop fields: centre, half sizes, turn. */
export interface Farm {
  x: number;
  z: number;
  halfU: number;
  halfV: number;
  rot: number;
}

/**
 * The farms: two in the home island's flat south-west, beside the low
 * lumps (as 0.3.0), and one on Orchard Isle's east side.
 */
export const FARMS: Farm[] = [
  { x: -250, z: 360, halfU: 118, halfV: 74, rot: 0 },
  { x: 150, z: 420, halfU: 88, halfV: 59, rot: 0 },
  { x: 575, z: 2700, halfU: 74, halfV: 52, rot: 0 },
];

/** Position in a farm's frame, or null outside it. */
export function inFarm(x: number, z: number): { u: number; v: number } | null {
  for (const f of FARMS) {
    const dx = x - f.x;
    const dz = z - f.z;
    const c = Math.cos(f.rot);
    const s = Math.sin(f.rot);
    const u = dx * c + dz * s;
    const v = -dx * s + dz * c;
    if (Math.abs(u) < f.halfU && Math.abs(v) < f.halfV) return { u, v };
  }
  return null;
}

/**
 * Orchards: rows of round fruit trees, east to west, one row on every
 * other terrain cell, so the grass between the rows (an alley a cell
 * wide) shows as stripes. Whole cells, from (x0, z0) to (x1, z1).
 */
export interface Orchard {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

/** Orchard Isle's orchards: on the hill's flank and down by the south bay. */
export const ORCHARDS: Orchard[] = [
  { x0: 250, z0: 2215, x1: 420, z1: 2420 },
  { x0: 165, z0: 2690, x1: 320, z1: 2850 },
];

/**
 * In an orchard: 1 on a row of trees, 0 in an alley between them, null
 * outside every orchard.
 */
export function inOrchard(x: number, z: number): 0 | 1 | null {
  const sx = snap(x);
  const sz = snap(z);
  for (const o of ORCHARDS)
    if (sx >= o.x0 && sx < o.x1 && sz >= o.z0 && sz < o.z1)
      return cellOf(z) % 2 === 0 ? 1 : 0;
  return null;
}

/**
 * True where nothing tall should stand: the island's runway with a long
 * approach at each end, home's hangar yard and tower, a margin round each.
 */
function keepClear(runways: readonly Runway[], x: number, z: number): boolean {
  for (const r of runways) {
    const { u, v } = runwayFrame(r, x, z);
    if (Math.abs(u) < r.length / 2 + 420 && Math.abs(v) < r.width / 2 + 55)
      return true;
    // The climb-out and approach widen as they leave the runway.
    const past = Math.abs(u) - r.length / 2;
    if (past > 0 && Math.abs(v) < r.width / 2 + 55 + past * 0.25) return true;
  }
  return (
    Math.abs(x - HANGAR_POS.x) < 75 &&
    z > HANGAR_POS.z - 40 &&
    z < HANGAR_POS.z + 70
  );
}

function slopeAt(world: World, x: number, z: number): number {
  const e = 6;
  const dx = (world.heightAt(x + e, z) - world.heightAt(x - e, z)) / (2 * e);
  const dz = (world.heightAt(x, z + e) - world.heightAt(x, z - e)) / (2 * e);
  return Math.hypot(dx, dz);
}

/**
 * What the scatter of one island works from: its look, its runways (only
 * its own: another island's approach is no business of this one's), its
 * world landmarks, and the square of the grid it walks, lined up with
 * home's (-r..r round the origin).
 */
function scatterFor(world: World, id: AirportId) {
  const isle = isleById(id);
  const { cx, cz, half } = isle.reach;
  const inside = (x: number, z: number) =>
    Math.abs(x - cx) <= half && Math.abs(z - cz) <= half;
  const runways = world.runways.filter((r) => inside(r.centre.x, r.centre.z));
  const landmarks = world.landmarks.filter((l) => inside(l.pos.x, l.pos.z));
  // Home's walk is -1000..1000 round the origin, 150 m in from its square.
  const R = half - 150;
  return {
    isle,
    look: isle.look,
    runways,
    landmarks,
    inside,
    gx0: cx - R,
    gx1: cx + R,
    gz0: cz - R,
    gz1: cz + R,
    /** Clear of the windmill and the waterfall's course. */
    nearLandmark(x: number, z: number): boolean {
      for (const l of landmarks) {
        if (l.kind === "windmill" && Math.hypot(x - l.pos.x, z - l.pos.z) < 34)
          return true;
        if (l.kind === "waterfall") {
          // Down the slope from the lip, the way it falls.
          const dx = x - l.pos.x;
          const dz = z - l.pos.z;
          const along = dx * Math.cos(l.rot) + dz * Math.sin(l.rot);
          const off = -dx * Math.sin(l.rot) + dz * Math.cos(l.rot);
          if (along > -20 && along < 175 && Math.abs(off) < 16) return true;
        }
      }
      return false;
    },
    nearHamlet(x: number, z: number): boolean {
      return isle.look.hamlets.some(
        (h) => Math.hypot(x - h.x, z - h.z) < h.r + 28
      );
    },
  };
}

const SPACING = 15;

/** Every tree on one island (home unless named), by kind. */
export function scatterTrees(
  world: World,
  id: AirportId = "home"
): Record<TreeKind, Prop[]> {
  const out: Record<TreeKind, Prop[]> = { round: [], pine: [], palm: [] };
  const sc = scatterFor(world, id);
  const { look, isle } = sc;
  const k = look.seed;
  const { x: ox, z: oz } = isle.def.centre;
  for (let gz = sc.gz0; gz <= sc.gz1; gz += SPACING) {
    for (let gx = sc.gx0; gx <= sc.gx1; gx += SPACING) {
      const j1 = hash(gx * 0.13 + k, gz * 0.17);
      const j2 = hash(gz * 0.11 + 7 + k, gx * 0.19 - 3);
      const x = gx + (j1 - 0.5) * SPACING * 0.9;
      const z = gz + (j2 - 0.5) * SPACING * 0.9;
      const h = world.heightAt(x, z);
      if (h < 1.6) continue;
      if (keepClear(sc.runways, x, z) || inFarm(x, z)) continue;
      if (inOrchard(x, z) !== null) continue;
      if (sc.nearHamlet(x, z)) continue;
      const pick = hash(x * 0.31 + 1 + k, z * 0.29 - 2);
      const slope = slopeAt(world, x, z);
      const rot = hash(x, z + 5) * Math.PI * 2;
      const tint = hash(x + 3, z - 9);
      // Palms along the beaches, in loose groups, leaning a little out to
      // sea (a palm's lean is along its own +x); none on the rocks.
      if (h < look.sand + 1.8) {
        const grove = noise(x + 40 + k, z - 70, 90);
        const from = 0.32 / look.palms;
        if (
          grove > from &&
          pick < Math.min(0.65, (grove - from) * 2 * look.palms) &&
          headland(x, z) < 0.4
        ) {
          const seaward = -Math.atan2(z - oz, x - ox) + (tint - 0.5) * 0.9;
          out.palm.push({
            x,
            y: h,
            z,
            s: 0.8 + tint * 0.45,
            rot: seaward,
            tint,
          });
        }
        continue;
      }
      if (h > look.treeLine || slope > look.treeSlope) continue;
      if (sc.nearLandmark(x, z)) continue;
      const wood = woodiness(x, z);
      // Woods where the noise says so; the odd lone tree in the open.
      let p = wood > 0.52 ? Math.min(0.7, (wood - 0.52) * 2.8) : 0.035;
      // Pine woods up the hills' shoulders, thinning towards the top.
      if (h > look.pinesFrom - 10)
        p = Math.max(p, 0.42 - Math.max(0, h - look.treeLine + 38) * 0.008);
      if (slope > 0.5) p *= 0.5;
      if (pick >= p) continue;
      // Rounded trees inland, pines only up the hills; on Palm Key mostly
      // palms all the way across.
      const highUp = h > look.pinesFrom + noise(x, z, 60) * 30;
      const s = 0.75 + hash(x * 1.7, z * 0.7) * 0.55 + (wood > 0.6 ? 0.15 : 0);
      if (look.inlandPalms > 0 && hash(x * 0.9 - k, z * 1.3) < look.inlandPalms)
        out.palm.push({
          x,
          y: h,
          z,
          s: 0.85 + tint * 0.5,
          rot: -Math.atan2(z - oz, x - ox) + (tint - 0.5) * 2,
          tint,
        });
      else
        (highUp ? out.pine : out.round).push({
          x,
          y: h,
          z,
          s,
          rot,
          tint,
        });
    }
  }
  // The world's own trees join the round ones.
  for (const l of sc.landmarks)
    if (
      l.kind === "tree" &&
      !inFarm(l.pos.x, l.pos.z) &&
      inOrchard(l.pos.x, l.pos.z) === null &&
      !sc.nearHamlet(l.pos.x, l.pos.z)
    ) {
      const t = {
        x: l.pos.x,
        y: l.pos.y,
        z: l.pos.z,
        s: l.scale * 0.85,
        rot: l.rot,
        tint: hash(l.pos.x, l.pos.z),
      };
      if (look.inlandPalms > 0 && t.tint < look.inlandPalms)
        out.palm.push({ ...t, s: 0.85 + t.tint * 0.5 });
      else out.round.push(t);
    }
  // The orchards' fruit trees: small, round and in rows.
  for (const o of ORCHARDS) {
    if (!sc.inside((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2)) continue;
    for (let z = snap(o.z0); z < o.z1; z += CELL) {
      if (inOrchard(o.x0 + CELL, z) !== 1) continue;
      for (let x = snap(o.x0) - CELL / 4; x < o.x1; x += CELL / 2) {
        if (inOrchard(x, z) === null) continue;
        const h = world.heightAt(x, z);
        if (h < 3 || keepClear(sc.runways, x, z)) continue;
        const tint = hash(x * 0.7 + 5, z * 0.3);
        out.round.push({
          x,
          y: h,
          z,
          s: 0.5 + tint * 0.12,
          rot: hash(z, x) * Math.PI * 2,
          tint: 0.55 + tint * 0.45,
        });
      }
    }
  }
  return out;
}

/**
 * Boulders on one island (home unless named): the world's shore rocks,
 * more on the hills and along the waterline, and clusters of big ones on
 * the headlands.
 */
export function scatterRocks(world: World, id: AirportId = "home"): Prop[] {
  const out: Prop[] = [];
  const sc = scatterFor(world, id);
  const k = sc.look.seed;
  for (const l of sc.landmarks)
    if (l.kind === "rock")
      out.push({
        x: l.pos.x,
        y: l.pos.y,
        z: l.pos.z,
        s: l.scale * 1.3,
        rot: l.rot,
        tint: hash(l.pos.x, l.pos.z),
      });
  const step = 22;
  for (let gz = sc.gz0; gz <= sc.gz1; gz += step) {
    for (let gx = sc.gx0; gx <= sc.gx1; gx += step) {
      const x = gx + (hash(gx * 0.7 + k, gz * 0.3) - 0.5) * step;
      const z = gz + (hash(gz * 0.5 + k, gx * 0.9 + 2) - 0.5) * step;
      const h = world.heightAt(x, z);
      if (h < -1.5 || keepClear(sc.runways, x, z) || inFarm(x, z)) continue;
      if (inOrchard(x, z) !== null) continue;
      const slope = slopeAt(world, x, z);
      const pick = hash(x * 0.23 - 4 + k, z * 0.37 + 8);
      // On the steep hills, and along the waterline here and there.
      const want =
        h > 30 ? Math.min(0.5, slope * 0.5 + (h > 100 ? 0.15 : 0)) : 0;
      const shore =
        h < 1.2 && h > -1.5 ? (noise(x - 30, z + 90, 120) > 0.6 ? 0.35 : 0) : 0;
      if (pick >= want + shore) continue;
      out.push({
        x,
        y: h,
        z,
        s: 0.8 + hash(x, z * 1.3) * 1.8,
        rot: hash(z, x) * Math.PI * 2,
        tint: hash(x - 1, z + 1),
      });
    }
  }
  // Clusters of big boulders (3 to 13 m, a big one in the middle) along the
  // headlands, from the grass down into the water, mostly half buried,
  // clear of the landmark on the point.
  const point = sc.look.point
    ? sc.landmarks.find((l) => l.kind === sc.look.point)
    : undefined;
  // The lighthouse's cottage stands 4 m east of it; the wreck is longer.
  const clearOfPoint = (x: number, z: number): boolean =>
    !point ||
    (point.kind === "wreck"
      ? Math.hypot(x - point.pos.x, z - point.pos.z) >= 26
      : Math.hypot(x - point.pos.x - 4, z - point.pos.z) >= 16);
  const cstep = 24;
  for (let gz = sc.gz0; gz <= sc.gz1; gz += cstep) {
    for (let gx = sc.gx0; gx <= sc.gx1; gx += cstep) {
      const cx = gx + (hash(gx * 0.41 + 5 + k, gz * 0.17 - 3) - 0.5) * cstep;
      const cz = gz + (hash(gz * 0.23 - 1 + k, gx * 0.61 + 9) - 0.5) * cstep;
      if (headland(cx, cz) < 0.55) continue;
      const hc = world.heightAt(cx, cz);
      if (hc < -3 || hc > 12 || keepClear(sc.runways, cx, cz)) continue;
      if (hash(cx * 0.19 - 7, cz * 0.31 + 2) > 0.75) continue;
      const n = 2 + Math.floor(hash(cx * 0.7, cz * 0.9 - 4) * 4);
      for (let j = 0; j < n; j++) {
        const a = hash(cx + j * 3.1, cz - j * 1.7) * Math.PI * 2;
        const r = j === 0 ? 0 : 5 + hash(cz + j, cx - j * 2.3) * 10;
        const x = cx + Math.cos(a) * r;
        const z = cz + Math.sin(a) * r;
        const h = world.heightAt(x, z);
        if (h < -2.5) continue;
        if (!clearOfPoint(x, z)) continue;
        const big = hash(x * 1.3 + 2, z * 0.7 - 5);
        out.push({
          x,
          y: h,
          z,
          s: j === 0 ? 2.4 + big * 1.4 : 1 + big * big * 1.8,
          rot: hash(z * 0.9, x * 1.1) * Math.PI * 2,
          tint: hash(x + 4, z - 2),
        });
      }
    }
  }
  return out;
}

/**
 * One island's houses (home unless named) round each hamlet's green, and
 * each farm's barn, silo and sheds.
 */
export function scatterBuildings(
  world: World,
  id: AirportId = "home"
): Building[] {
  const out: Building[] = [];
  const sc = scatterFor(world, id);
  const k = sc.look.seed;
  const at = (
    kind: Building["kind"],
    x: number,
    z: number,
    rot: number,
    s = 1
  ) =>
    out.push({
      kind,
      x,
      z,
      y: world.heightAt(x, z),
      rot,
      s,
      tint: hash(x * 0.9, z * 1.1),
    });
  for (const hm of sc.look.hamlets) {
    for (let i = 0; i < hm.n; i++) {
      const a = (i / hm.n) * Math.PI * 2 + hash(i + k, 3) * 0.3;
      const r = hm.r + hash(i + k, 7) * 14;
      // Each house faces the green.
      at(
        "house",
        hm.x + Math.cos(a) * r,
        hm.z + Math.sin(a) * r,
        -a + Math.PI / 2,
        0.9 + hash(i + k, 9) * 0.35
      );
    }
  }
  const { cx, cz, half } = sc.isle.reach;
  for (const f of FARMS) {
    if (Math.abs(f.x - cx) > half || Math.abs(f.z - cz) > half) continue;
    const c = Math.cos(f.rot);
    const s = Math.sin(f.rot);
    // The yard at one corner, outside the fields.
    const u = -f.halfU - 26;
    const v = -f.halfV + 30;
    const yx = f.x + u * c - v * s;
    const yz = f.z + u * s + v * c;
    at("barn", yx, yz, -f.rot, 1);
    at("silo", yx + 14 * c + 12 * s, yz + 14 * s - 12 * c, 0, 1);
    at("house", yx - 4 * c - 26 * s, yz - 4 * s + 26 * c, -f.rot, 1);
    at("shed", yx + 18 * c - 22 * s, yz + 18 * s + 22 * c, -f.rot + 0.1, 1);
  }
  return out;
}
