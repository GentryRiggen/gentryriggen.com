import type { HullStation, ShipSpec } from "../ships/types";
import { floorAt } from "../sim/seabed";
import type { BodyPose } from "../sim/track";
import { earthToShip, shipToEarth } from "../walk/slope";
import type { LiePart, WreckLie } from "./lie";
import type { DiveSite, V3 } from "./types";

/**
 * Where the dive's aged look is scattered (spec R18, R19): rusticles on
 * her downward-facing hull, the debris field between a broken wreck's
 * parts and the heaps of torn plating and fallen deck at her torn ends.
 * Pure and seeded: the same wreck and seed always give the same spots.
 * Earth frame (x along her first heading, y to port, z up, 0 the sea).
 */

/** Rusticles drawn on a whole old wreck at age 1 (one instanced draw). */
export const RUSTICLES_FULL = 360;
/** The most the scene draws (its instance buffer). */
export const RUSTICLES_MAX = 400;
/** A face hangs a rusticle when its earth normal points this far down. */
const RUSTICLE_DOWN = -0.15;
/** Rusticles hang only this far over the floor or more (m). */
const RUSTICLE_FLOOR_M = 0.8;
/** A rusticle's tip stays this far over the floor (m). */
const RUSTICLE_GAP_M = 0.1;

/** The debris field's pieces at most, and its tear heaps' per torn end. */
export const DEBRIS_MAX = 400;
export const TEAR_HEAP_PIECES = 14;
/** A debris clump's spread (m, one standard deviation). */
const CLUMP_M = 4.5;
/** The second clump this far on from the middle (where the Go stop looks). */
const DEBRIS_AHEAD_M = 12;

/** A seeded generator (mulberry32): 0..1, the same run for a seed. */
export function seededRandom(seed: number): () => number {
  let a = Math.floor(Number.isFinite(seed) ? seed : 0) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * `base` mixed with `ids` (FNV-1a over their text): a seed per wreck, so
 * a crossover (one ship in another's story) never copies another wreck's
 * pattern exactly, and the same wreck always gets the same one.
 */
export function seedFor(base: number, ...ids: readonly string[]): number {
  let h = (0x811c9dc5 ^ Math.floor(Number.isFinite(base) ? base : 0)) >>> 0;
  for (const id of ids) {
    for (let i = 0; i < id.length; i += 1) {
      h ^= id.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    // A separator, so ("ab", "c") and ("a", "bc") differ.
    h = Math.imul(h ^ 0x2f, 0x01000193) >>> 0;
  }
  return h;
}

/** How many rusticles her site's age gives the wreck (none without). */
export function rusticleCount(site: DiveSite): number {
  if (!site.rusticles) return 0;
  const age = Math.min(1, Math.max(0, site.age));
  return Math.min(RUSTICLES_MAX, Math.round(RUSTICLES_FULL * age));
}

/** One rusticle: where it hangs from her, which way her face looks, its size. */
export interface RusticleSpot {
  /** On her hull (earth). It hangs straight down from here. */
  pos: V3;
  /** Her face's outward normal there (earth, unit; z < 0: facing down). */
  normal: V3;
  /** Length (m) and radius at the top (m). */
  length: number;
  radius: number;
}

/** A station's half-breadth at height z (its offsets, linear; 0 past them). */
function hbAt(st: HullStation, z: number): number {
  const o = st.offsets;
  if (o.length === 0 || z < o[0][0]) return 0;
  for (let i = 1; i < o.length; i += 1)
    if (z <= o[i][0]) {
      const [z0, h0] = o[i - 1];
      const [z1, h1] = o[i];
      const u = z1 > z0 ? (z - z0) / (z1 - z0) : 0;
      return h0 + (h1 - h0) * u;
    }
  return o[o.length - 1][1];
}

/** Her half-breadth at ship (x, z), between her stations. */
export function halfBreadthAt(spec: ShipSpec, x: number, z: number): number {
  const st = spec.stations;
  if (st.length === 0) return 0;
  if (x <= st[0].x) return hbAt(st[0], z);
  for (let i = 1; i < st.length; i += 1)
    if (x <= st[i].x) {
      const a = st[i - 1];
      const b = st[i];
      const u = b.x > a.x ? (x - a.x) / (b.x - a.x) : 0;
      return hbAt(a, z) + (hbAt(b, z) - hbAt(a, z)) * u;
    }
  return hbAt(st[st.length - 1], z);
}

/** A ship-frame direction under the pose, in earth (unit when `d` is). */
function dirToEarth(pose: BodyPose, d: readonly number[]): V3 {
  const o = shipToEarth(pose, [0, 0, 0]);
  const e = shipToEarth(pose, d);
  return [e[0] - o[0], e[1] - o[1], e[2] - o[2]];
}

/** The ship x a part holds, clipped to her hull. */
function spanOf(part: LiePart, spec: ShipSpec): [number, number] {
  const st = spec.stations;
  return [
    Math.max(st[0].x, part.fromX),
    Math.min(st[st.length - 1].x, part.toX),
  ];
}

/**
 * `count` rusticles on one part of her (R18): on her plating where its
 * face points down in earth (the bow's flare, the counter, the bilge, a
 * side turned under by her heel), clear of the floor and under the sea,
 * picked by a seeded rule weighted to the faces that look most down.
 * Hanging straight down; longer where she is older is the caller's
 * count. Empty when nothing of her faces down.
 */
export function rusticleSpots(
  spec: ShipSpec,
  part: LiePart,
  count: number,
  seed: number
): RusticleSpot[] {
  const n = Math.max(0, Math.min(RUSTICLES_MAX, Math.floor(count)));
  if (n === 0 || spec.stations.length < 2) return [];
  const [lo, hi] = spanOf(part, spec);
  if (!(hi > lo)) return [];
  const pose = part.pose;
  const st = spec.stations;
  // The candidate faces: between each pair of stations in her span and
  // each pair of offset levels, both sides.
  const faces: {
    x0: number;
    x1: number;
    z0: number;
    z1: number;
    side: 1 | -1;
    w: number;
    normal: V3;
  }[] = [];
  let total = 0;
  for (let i = 1; i < st.length; i += 1) {
    const x0 = Math.max(lo, st[i - 1].x);
    const x1 = Math.min(hi, st[i].x);
    if (!(x1 > x0)) continue;
    const levels =
      st[i].offsets.length >= st[i - 1].offsets.length ? st[i] : st[i - 1];
    for (let k = 1; k < levels.offsets.length; k += 1) {
      const z0 = levels.offsets[k - 1][0];
      const z1 = levels.offsets[k][0];
      if (!(z1 > z0)) continue;
      const xm = (x0 + x1) / 2;
      const zm = (z0 + z1) / 2;
      const dhdz =
        (halfBreadthAt(spec, xm, z1) - halfBreadthAt(spec, xm, z0)) / (z1 - z0);
      const dhdx =
        (halfBreadthAt(spec, x1, zm) - halfBreadthAt(spec, x0, zm)) / (x1 - x0);
      if (halfBreadthAt(spec, xm, zm) < 0.05) continue;
      for (const side of [1, -1] as const) {
        // Outward: across her side, back along her taper, down her flare.
        const nx = -dhdx;
        const ny = side;
        const nz = -dhdz;
        const len = Math.hypot(nx, ny, nz);
        const normal = dirToEarth(pose, [nx / len, ny / len, nz / len]);
        if (normal[2] >= RUSTICLE_DOWN) continue;
        const w = (-normal[2] - -RUSTICLE_DOWN) * (x1 - x0) * (z1 - z0);
        if (!(w > 0)) continue;
        faces.push({ x0, x1, z0, z1, side, w, normal });
        total += w;
      }
    }
  }
  if (faces.length === 0 || !(total > 0)) return [];
  const rand = seededRandom(seed);
  const spots: RusticleSpot[] = [];
  // A few misses (a spot under the floor or out of the sea) are retried.
  for (let tries = 0; spots.length < n && tries < n * 6; tries += 1) {
    let pick = rand() * total;
    let f = faces[faces.length - 1];
    for (const face of faces) {
      pick -= face.w;
      if (pick <= 0) {
        f = face;
        break;
      }
    }
    const x = f.x0 + (f.x1 - f.x0) * rand();
    const z = f.z0 + (f.z1 - f.z0) * rand();
    const hb = halfBreadthAt(spec, x, z);
    const pos = shipToEarth(pose, [x, f.side * hb, z]);
    if (pos[2] > -0.5) continue;
    const clearance = pos[2] - floorAt(spec, pos[0], pos[1]);
    if (!(clearance >= RUSTICLE_FLOOR_M)) continue;
    spots.push({
      pos,
      normal: f.normal,
      // Never down into the seabed: at most its clearance, less a hand.
      length: Math.min(0.4 + 1.4 * rand() * rand(), clearance - RUSTICLE_GAP_M),
      radius: 0.05 + 0.12 * rand(),
    });
  }
  return spots;
}

/** A kind of thing in the debris field. */
export type DebrisKind = "plate" | "coal" | "china" | "cargo";

/** One piece of debris or fallen plating on the floor. */
export interface DebrisSpot {
  kind: DebrisKind;
  /** Its middle on the floor (earth; z the floor there). */
  pos: V3;
  /** Size (m): length, breadth, thickness. */
  size: V3;
  /** Its turn about the vertical, and its tilt (rad). */
  yaw: number;
  pitch: number;
  roll: number;
}

/**
 * What her debris field holds (R19), from her data: plating always; coal
 * for a ship of the coal-fired years (built before 1950); small china for
 * a ship that carried people, not cargo (no laden hold); her cargo
 * (the Fitzgerald's taconite pellets) for one with laden holds.
 */
export function debrisKinds(spec: ShipSpec): DebrisKind[] {
  const laden = spec.compartments.some((c) => (c.cargoT ?? 0) > 0);
  const kinds: DebrisKind[] = ["plate"];
  if (spec.year < 1950) kinds.push("coal");
  kinds.push(laden ? "cargo" : "china");
  return kinds;
}

/** The size range of each kind (m: length, breadth, thickness). */
function sizeOf(kind: DebrisKind, r: () => number): V3 {
  switch (kind) {
    case "plate":
      return [1 + 3 * r(), 0.6 + 1.6 * r(), 0.06];
    case "coal":
      return [0.2 + 0.35 * r(), 0.18 + 0.3 * r(), 0.15 + 0.2 * r()];
    case "china":
      return [0.12 + 0.18 * r(), 0.1 + 0.15 * r(), 0.03];
    case "cargo":
      // A low spill of pellets.
      return [0.8 + 1.2 * r(), 0.6 + 1 * r(), 0.12];
  }
}

/** Whether an earth point is inside the plan of any part of her (with a margin). */
function underHer(
  p: V3,
  lie: WreckLie,
  spec: ShipSpec,
  margin: number
): boolean {
  for (const part of lie.parts) {
    const [lo, hi] = spanOf(part, spec);
    const s = earthToShip(part.pose, p);
    if (s[0] < lo - margin || s[0] > hi + margin) continue;
    if (s[2] > spec.sheerZ(Math.min(hi, Math.max(lo, s[0]))) + 20) continue;
    if (Math.abs(s[1]) < spec.beam / 2 + margin) return true;
  }
  return false;
}

const partNamed = (lie: WreckLie, id: BodyPose["part"]) =>
  lie.parts.find((k) => k.pose.part === id) ?? null;

/** A standard normal (Box–Muller) from the generator. */
function gauss(r: () => number): number {
  const u = Math.max(1e-9, r());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

/**
 * The debris field between a broken wreck's parts (R19): `count` pieces
 * of her kinds (`debrisKinds`) in clumps along the line from the stern
 * part to the bow part (projected along that line within −0.1..1.1 of
 * the way, one clump always at the middle, where the Go stop looks), on
 * the floor and never under her. A whole wreck has none.
 */
export function debrisSpots(
  lie: WreckLie,
  spec: ShipSpec,
  count: number,
  seed: number
): DebrisSpot[] {
  const n = Math.max(0, Math.min(DEBRIS_MAX, Math.floor(count)));
  const stern = partNamed(lie, "stern");
  const bow = partNamed(lie, "bow");
  if (!lie.broken || !stern || !bow || n === 0) return [];
  const sx = stern.pose.x;
  const sy = stern.pose.y;
  const dx = bow.pose.x - sx;
  const dy = bow.pose.y - sy;
  const gap = Math.hypot(dx, dy);
  if (!(gap > 1e-3)) return [];
  const ux = dx / gap;
  const uy = dy / gap;
  const kinds = debrisKinds(spec);
  const rand = seededRandom(seed);
  // Clumps along the line, about one each 30 m: the first two at the
  // middle and 12 m on, under and ahead of the Go stop (lie.ts).
  const clumps = Math.max(4, Math.min(30, Math.round(gap / 30)));
  const centres: [number, number][] = [];
  for (let c = 0; c < clumps; c += 1) {
    const along =
      c === 0
        ? 0.5
        : c === 1
          ? 0.5 + DEBRIS_AHEAD_M / gap
          : -0.05 + 1.1 * rand();
    const side = c < 2 ? 0 : gauss(rand) * Math.min(40, 4 + gap * 0.05);
    centres.push([sx + dx * along - uy * side, sy + dy * along + ux * side]);
  }
  const spots: DebrisSpot[] = [];
  for (let tries = 0; spots.length < n && tries < n * 8; tries += 1) {
    // The Go stop's two clumps hold a third of the pieces between them.
    const pick = rand();
    const c =
      pick < 0.3
        ? centres[pick < 0.15 ? 0 : 1]
        : centres[Math.floor(rand() * centres.length) % centres.length];
    const x = c[0] + gauss(rand) * CLUMP_M;
    const y = c[1] + gauss(rand) * CLUMP_M;
    const along = ((x - sx) * ux + (y - sy) * uy) / gap;
    if (along < -0.1 || along > 1.1) continue;
    const pos: V3 = [x, y, floorAt(spec, x, y)];
    if (!Number.isFinite(pos[2]) || pos[2] > 0) continue;
    if (underHer(pos, lie, spec, 1.5)) continue;
    // Plates and coal most, china and cargo fewer.
    const k = rand();
    const kind =
      k < 0.45
        ? kinds[0]
        : k < 0.8
          ? kinds[kinds.length > 2 ? 1 : 0]
          : kinds[kinds.length - 1];
    spots.push({
      kind,
      pos,
      size: sizeOf(kind, rand),
      yaw: rand() * Math.PI * 2,
      pitch: (rand() - 0.5) * 0.5,
      roll: (rand() - 0.5) * 0.5,
    });
  }
  return spots;
}

/**
 * The heaps of torn plating and fallen deck at each torn end of a broken
 * wreck (R19): `TEAR_HEAP_PIECES` plates on the floor just off each end,
 * tilted as they fell, never under her. A whole wreck has none.
 */
export function tearHeap(
  lie: WreckLie,
  spec: ShipSpec,
  seed: number
): DebrisSpot[] {
  const stern = partNamed(lie, "stern");
  const bow = partNamed(lie, "bow");
  if (!lie.broken || lie.breakX === null || !stern || !bow) return [];
  const rand = seededRandom(seed ^ 0x5eed);
  const out: DebrisSpot[] = [];
  const reach = Math.max(4, spec.beam * 0.6);
  for (const [part, sign] of [
    [stern, 1],
    [bow, -1],
  ] as const) {
    const x = lie.breakX;
    const end = shipToEarth(part.pose, [x, 0, 0]);
    // Off the open end, away from the part.
    const away = dirToEarth(part.pose, [sign, 0, 0]);
    const h = Math.hypot(away[0], away[1]) || 1;
    const ax = away[0] / h;
    const ay = away[1] / h;
    let placed = 0;
    for (let tries = 0; placed < TEAR_HEAP_PIECES && tries < 200; tries += 1) {
      const out1 = reach * (0.3 + rand());
      const side = (rand() - 0.5) * spec.beam * 1.2;
      const px = end[0] + ax * out1 - ay * side;
      const py = end[1] + ay * out1 + ax * side;
      const pos: V3 = [px, py, floorAt(spec, px, py)];
      if (!Number.isFinite(pos[2]) || pos[2] > 0) continue;
      if (underHer(pos, lie, spec, 0.5)) continue;
      out.push({
        kind: "plate",
        pos,
        size: [2 + 5 * rand(), 1 + 3 * rand(), 0.15],
        yaw: rand() * Math.PI * 2,
        pitch: (rand() - 0.5) * 1.2,
        roll: (rand() - 0.5) * 1.2,
      });
      placed += 1;
    }
  }
  return out;
}
