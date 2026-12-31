import type { BufferGeometry } from "three";
import type { FunId, ToyId } from "@/lib/tides-out/cars";

/** `glow` is drawn unlit. One draw call each: position, normal, color. */
export interface ToyModel {
  body: BufferGeometry;
  glow?: BufferGeometry;
}
/**
 * A toy's middle is at 0, 0, 0 (it tumbles round it), standing up along y,
 * its front to +x, filling `TOYS[id]` in lib/tides-out/toys.ts exactly.
 */
export type BuildToys = Record<ToyId, () => ToyModel>;
/** A fun thing's foot is at y = 0, facing +x; see the brief for its places. */
export type BuildFun = Record<FunId, () => ToyModel>;
