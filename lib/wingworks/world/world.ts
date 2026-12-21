// World description. Pure data plus a height function: the flight sim collides
// against heightAt and the scene builds its terrain mesh from the same one.
import { v3, type Vec3 } from "../math";

export interface Runway {
  id: string;
  centre: Vec3;
  /** Radians about y; 0 points along +x. */
  heading: number;
  length: number;
  width: number;
}

/** The archipelago's islands, each with one airport of the same name. */
export type AirportId = "home" | "palm" | "orchard" | "ridge";

export interface Airport {
  id: AirportId;
  /** Its runway's id. */
  runway: string;
  island: AirportId;
  /**
   * The way a delivery starts rolling along the runway (1: along its
   * heading, -1: against it), toward the more open water.
   */
  takeoffDir: 1 | -1;
}

export interface Landmark {
  id: string;
  kind:
    | "lighthouse"
    | "windsock"
    | "tower"
    | "tree"
    | "rock"
    | "wreck"
    | "windmill"
    | "waterfall";
  pos: Vec3;
  scale: number;
  rot: number;
}

export interface World {
  id: string;
  seaLevel: 0;
  /** Terrain height. At most -2 in open sea; flat over every runway. */
  heightAt(x: number, z: number): number;
  runways: Runway[];
  /** One per island, on its runway. */
  airports: Airport[];
  landmarks: Landmark[];
  /** Soft wall: past this radius the plane is turned back. */
  bounds: { cx: number; cz: number; radius: number };
  /** The hangar end of the home runway. */
  spawn: { runway: string; pos: Vec3; heading: number };
}

/** Position of (x, z) in a runway's frame: u along it, v across it. */
export function runwayFrame(
  r: Runway,
  x: number,
  z: number
): { u: number; v: number } {
  const dx = x - r.centre.x;
  const dz = z - r.centre.z;
  const c = Math.cos(r.heading);
  const s = Math.sin(r.heading);
  // Heading rotates +x towards +z about y.
  return { u: dx * c + dz * s, v: -dx * s + dz * c };
}

/** The runway under (x, z), or null. */
export function onRunway(w: World, x: number, z: number): Runway | null {
  for (const r of w.runways) {
    const { u, v } = runwayFrame(r, x, z);
    if (Math.abs(u) <= r.length / 2 && Math.abs(v) <= r.width / 2) return r;
  }
  return null;
}

/** What a falling thing lands on: the terrain, or the sea over it. */
export function surfaceAt(w: World, x: number, z: number): number {
  return Math.max(w.heightAt(x, z), w.seaLevel);
}

/** Unit normal of `surfaceAt` (straight up on the sea). */
export function surfaceNormal(w: World, x: number, z: number): Vec3 {
  if (w.heightAt(x, z) <= w.seaLevel) return { x: 0, y: 1, z: 0 };
  const e = 0.5;
  const dx = (surfaceAt(w, x + e, z) - surfaceAt(w, x - e, z)) / (2 * e);
  const dz = (surfaceAt(w, x, z + e) - surfaceAt(w, x, z - e)) / (2 * e);
  const k = 1 / Math.sqrt(dx * dx + 1 + dz * dz);
  return { x: -dx * k, y: k, z: -dz * k };
}

/** Metres in from a runway's end where a takeoff lines up (as the spawn). */
export const LINE_UP_IN = 15;

export type Start = World["spawn"];

/**
 * Where a flight starts on a runway: lined up `LINE_UP_IN` metres in from
 * the end it rolls away from, facing along `dir` (1: the runway's heading,
 * -1: against it).
 */
export function startOn(world: World, runway: string, dir: 1 | -1): Start {
  const r = world.runways.find((x) => x.id === runway);
  if (!r) throw new Error(`no runway ${runway}`);
  const u = -dir * (r.length / 2 - LINE_UP_IN);
  const x = r.centre.x + u * Math.cos(r.heading);
  const z = r.centre.z + u * Math.sin(r.heading);
  return {
    runway,
    pos: v3(x, surfaceAt(world, x, z), z),
    heading: r.heading + (dir < 0 ? Math.PI : 0),
  };
}
