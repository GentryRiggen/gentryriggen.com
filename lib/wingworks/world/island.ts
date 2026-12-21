// One island of the archipelago: a shoreline round its centre, a few hills,
// a runway (and any other flat pads) pressed flat into it, and the things
// that stand on it. Every island shares the one coast profile, so the open
// sea round each is the same depth and they join in one height field.
import type { AirportId, Landmark, Runway } from "./world";
import { runwayFrame } from "./world";

/** A round hill: centre (world x, z), spread `s` m, height `h` m. */
export interface Bump {
  x: number;
  z: number;
  s: number;
  h: number;
}

export interface IslandDef {
  id: AirportId;
  /** World position the shoreline is measured round. */
  centre: { x: number; z: number };
  /** Shoreline radius (m from the centre) by angle round it. */
  shoreR(theta: number): number;
  /** Hills, in world coordinates. */
  bumps: Bump[];
  runway: Runway;
  /** Other flat places, levelled before the runway (home's hangar yard). */
  pads?: Runway[];
  /**
   * The island's landmarks, placed on `heightAt` (the world's). Seeded per
   * island: the same every time it is called.
   */
  landmarks(heightAt: (x: number, z: number) => number): Landmark[];
}

/** The sea floor out past every coast, m. */
export const OPEN_SEA = -8;
/** Land plateau a coast rises to, m (and the sea is as deep below 0). */
const COAST = 8;
/** Half the width of the beach slope across the shoreline, m. */
const COAST_HALF = 120;
/** A flat pad blends into the land over this many metres. */
const BLEND = 40;

export const smooth = (t: number): number => {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * (3 - 2 * c);
};

const FLATS = new WeakMap<IslandDef, readonly Runway[]>();
function flatsOf(def: IslandDef): readonly Runway[] {
  let f = FLATS.get(def);
  if (!f) {
    f = def.pads ? [...def.pads, def.runway] : [def.runway];
    FLATS.set(def, f);
  }
  return f;
}

/** Terrain height of one island alone: its coast, hills and flat pads. */
export function islandHeight(def: IslandDef, x: number, z: number): number {
  const dx0 = x - def.centre.x;
  const dz0 = z - def.centre.z;
  const d = def.shoreR(Math.atan2(dz0, dx0)) - Math.hypot(dx0, dz0);
  let h = COAST * (2 * smooth((d + COAST_HALF) / (2 * COAST_HALF)) - 1);
  for (const b of def.bumps) {
    const dx = x - b.x;
    const dz = z - b.z;
    h += b.h * Math.exp(-(dx * dx + dz * dz) / (b.s * b.s));
  }
  for (const r of flatsOf(def)) {
    const { u, v } = runwayFrame(r, x, z);
    const ex = Math.max(Math.abs(u) - r.length / 2, 0);
    const ez = Math.max(Math.abs(v) - r.width / 2, 0);
    const dd = Math.hypot(ex, ez);
    if (dd < BLEND) h += (r.centre.y - h) * smooth(1 - dd / BLEND);
  }
  return h;
}

/** A fixed seeded LCG: the same numbers from the same seed, every time. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
