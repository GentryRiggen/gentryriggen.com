import { sameRoom } from "@/lib/tattletale/inside/place";
import type { Stage } from "./engine/Stage";

interface Spot {
  x: number;
  z: number;
}

/** From outside you hear every room, and none of them loudly. */
const OUT = 0.6;
/** And from in one, the next one through the wall. */
const WALLED = 0.65;

/**
 * How something over there sounds to you: to which side, how loud, and is
 * there a wall between. Out, it is where you see it on the screen.
 */
export function earsOf(
  stage: Stage,
  at: Spot,
  me: Spot
): { pan: number; gain: number; wall: number } {
  const m = stage.camera.matrixWorld.elements;
  const [dx, dz] = [at.x - m[12], at.z - m[14]];
  const far = Math.hypot(dx, dz) || 1;
  const pan = ((dx * m[0] + dz * m[2]) / far) * 0.8;
  if (stage.view === "out") return { pan: pan * 1.6, gain: OUT, wall: 0 };
  const isWalled = !sameRoom(stage.room, at, me);
  return isWalled ? { pan, gain: WALLED, wall: 1 } : { pan, gain: 1, wall: 0 };
}
