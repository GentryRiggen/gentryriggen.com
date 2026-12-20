// World description. Pure data plus a height function: the flight sim collides
// against heightAt and the scene builds its terrain mesh from the same one.
import type { Vec3 } from "../math";

export interface Runway {
  id: string;
  centre: Vec3;
  /** Radians about y; 0 points along +x. */
  heading: number;
  length: number;
  width: number;
}

export interface Landmark {
  id: string;
  kind: "lighthouse" | "windsock" | "tower" | "tree" | "rock";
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
