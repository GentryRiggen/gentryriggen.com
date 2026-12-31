import type { BufferGeometry } from "three";
import type { BackId, NoseId, WheelId, WhoId } from "@/lib/tides-out/cars";

export interface PartModel {
  body: BufferGeometry;
  glow?: BufferGeometry;
  /** Turns round +x through `at`, all the time: a drill, a propeller. */
  spin?: { body: BufferGeometry; at: [number, number, number] };
}
/**
 * PAINT (cars/spec.ts) works on all of these. Wheels: the axle along z, the
 * middle at 0, 0, 0, radius 1 and 1 wide (z from -0.5 to 0.5); the car scales
 * them by (r, r, w). `square` is 1.7 across its flats.
 */
export type BuildWheel = Record<WheelId, () => PartModel>;
/** Stands on the back of the car at 0, 0, 0, facing +x. */
export type BuildBack = Record<Exclude<BackId, "none">, () => PartModel>;
/** Bolted to the front at 0, 0, 0, sticking out along +x. */
export type BuildNose = Record<Exclude<NoseId, "none">, () => PartModel>;
/** Sitting, foot at y = 0, as the four in models/drivers.ts. */
export type BuildWho = Record<WhoId, () => PartModel>;
