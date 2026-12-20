// Where the island's decorations stand: woods, lone trees, palms on the
// beach, boulders, a farm and a hamlet. Decoration only (nothing here
// collides); the world's own landmarks stay where lib/wingworks puts them.
// Deterministic: the island looks the same every flight.
import { runwayFrame, type World } from "@/lib/wingworks/world/world";
import { HANGAR_POS } from "@/lib/wingworks/world/home";
import { hash } from "../../look/hash";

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

/** The farm in the island's flat south-west, beside the low lumps. */
export const FARMS: Farm[] = [
  { x: -250, z: 360, halfU: 118, halfV: 74, rot: 0 },
  { x: 150, z: 420, halfU: 88, halfV: 59, rot: 0 },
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

/** The hamlet: a loose ring of houses round a green. */
const HAMLET = { x: -520, z: -40 };

function nearHamlet(x: number, z: number): boolean {
  return Math.hypot(x - HAMLET.x, z - HAMLET.z) < 62;
}

/**
 * True where nothing tall should stand: the runway with a long approach
 * at each end, the hangar's yard and the tower, a margin round each.
 */
export function keepClear(world: World, x: number, z: number): boolean {
  for (const r of world.runways) {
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

const SPACING = 15;

/** Every tree on the island, by kind. */
export function scatterTrees(world: World): Record<TreeKind, Prop[]> {
  const out: Record<TreeKind, Prop[]> = { round: [], pine: [], palm: [] };
  const R = 1000;
  for (let gz = -R; gz <= R; gz += SPACING) {
    for (let gx = -R; gx <= R; gx += SPACING) {
      const j1 = hash(gx * 0.13, gz * 0.17);
      const j2 = hash(gz * 0.11 + 7, gx * 0.19 - 3);
      const x = gx + (j1 - 0.5) * SPACING * 0.9;
      const z = gz + (j2 - 0.5) * SPACING * 0.9;
      const h = world.heightAt(x, z);
      if (h < 1.6) continue;
      if (keepClear(world, x, z) || inFarm(x, z)) continue;
      if (nearHamlet(x, z)) continue;
      const pick = hash(x * 0.31 + 1, z * 0.29 - 2);
      const slope = slopeAt(world, x, z);
      const rot = hash(x, z + 5) * Math.PI * 2;
      const tint = hash(x + 3, z - 9);
      // Palms along the top of the beach, in loose groups.
      if (h < 4.2) {
        const grove = noise(x + 40, z - 70, 90);
        if (grove > 0.55 && pick < (grove - 0.55) * 1.6)
          out.palm.push({ x, y: h, z, s: 0.8 + tint * 0.45, rot, tint });
        continue;
      }
      if (h > 118 || slope > 0.85) continue;
      const wood = woodiness(x, z);
      // Woods where the noise says so; the odd lone tree in the open.
      let p = wood > 0.52 ? Math.min(0.7, (wood - 0.52) * 2.8) : 0.035;
      // Pine woods up the hill's shoulders, thinning towards the top.
      if (h > 38) p = Math.max(p, 0.42 - Math.max(0, h - 80) * 0.008);
      if (slope > 0.5) p *= 0.5;
      if (pick >= p) continue;
      const highUp = h > 32 + noise(x, z, 60) * 30;
      const s = 0.75 + hash(x * 1.7, z * 0.7) * 0.55 + (wood > 0.6 ? 0.15 : 0);
      (highUp || (wood > 0.72 && tint > 0.55) ? out.pine : out.round).push({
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
  for (const l of world.landmarks)
    if (
      l.kind === "tree" &&
      !inFarm(l.pos.x, l.pos.z) &&
      !nearHamlet(l.pos.x, l.pos.z)
    )
      out.round.push({
        x: l.pos.x,
        y: l.pos.y,
        z: l.pos.z,
        s: l.scale * 0.85,
        rot: l.rot,
        tint: hash(l.pos.x, l.pos.z),
      });
  return out;
}

/** Boulders: the world's shore rocks, plus more on the hill and beaches. */
export function scatterRocks(world: World): Prop[] {
  const out: Prop[] = [];
  for (const l of world.landmarks)
    if (l.kind === "rock")
      out.push({
        x: l.pos.x,
        y: l.pos.y,
        z: l.pos.z,
        s: l.scale * 1.3,
        rot: l.rot,
        tint: hash(l.pos.x, l.pos.z),
      });
  const R = 1000;
  const step = 22;
  for (let gz = -R; gz <= R; gz += step) {
    for (let gx = -R; gx <= R; gx += step) {
      const x = gx + (hash(gx * 0.7, gz * 0.3) - 0.5) * step;
      const z = gz + (hash(gz * 0.5, gx * 0.9 + 2) - 0.5) * step;
      const h = world.heightAt(x, z);
      if (h < -1.5 || keepClear(world, x, z) || inFarm(x, z)) continue;
      const slope = slopeAt(world, x, z);
      const pick = hash(x * 0.23 - 4, z * 0.37 + 8);
      // On the steep hill, and along the waterline here and there.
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
  return out;
}

/** Houses round the hamlet's green, and the farm's barn, silo and sheds. */
export function scatterBuildings(world: World): Building[] {
  const out: Building[] = [];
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
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + hash(i, 3) * 0.3;
    const r = 34 + hash(i, 7) * 14;
    // Each house faces the green.
    at(
      "house",
      HAMLET.x + Math.cos(a) * r,
      HAMLET.z + Math.sin(a) * r,
      -a + Math.PI / 2,
      0.9 + hash(i, 9) * 0.35
    );
  }
  for (const f of FARMS) {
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
