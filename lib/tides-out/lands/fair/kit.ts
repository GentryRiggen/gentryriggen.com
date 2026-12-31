import type { Ride } from "../../rides";
import { clamp } from "../../math";
import { makePlace } from "../place";
import type { LandWorld, Plan } from "../types";
import type { Show } from "./shows";

/** A place at the funfair: a land's world, and what is going on in it. The
 *  picture (components/tides-out/engine/lands/fair) reads `show`. */
export interface FairWorld extends LandWorld {
  show: Show;
}

export interface FairPlan extends Plan {
  show: Show;
  rides?: readonly Ride[];
  /** Kept inside a box this big (half of it each way), and not a round. */
  box?: { x: number; z: number };
  /** A floor that moves, in place of the still one. */
  floorAt?(x: number, z: number): number;
}

/** `makePlace`, with floors that move, walls that are straight, and rides. */
export function makeFair(p: FairPlan): FairWorld {
  const { show, rides, box, floorAt, ...plan } = p;
  const w = makePlace(plan);
  const out: FairWorld = { ...w, show };
  if (rides) out.rides = rides;
  if (box)
    out.edge = (x, z) => {
      const at = { x: clamp(x, -box.x, box.x), z: clamp(z, -box.z, box.z) };
      return at.x === x && at.z === z ? null : at;
    };
  if (floorAt) {
    out.ground = floorAt;
    out.slope = (x, z, cx, cz) => {
      const a = floorAt(x + cx * 3, z + cz * 3);
      const b = floorAt(x - cx * 3, z - cz * 3);
      return a < w.floor || b < w.floor ? 0 : clamp((a - b) / 6, -2, 2);
    };
  }
  return out;
}

/** What world a run is in: each level knows its own show. */
export function showOf<K extends Show["kind"]>(
  w: LandWorld,
  kind: K
): Extract<Show, { kind: K }> {
  const { show } = w as FairWorld;
  if (show.kind !== kind) throw new Error(`Not the ${kind}: ${show.kind}`);
  return show as Extract<Show, { kind: K }>;
}
