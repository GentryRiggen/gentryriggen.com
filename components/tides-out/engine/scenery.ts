import type { Scene, Vector3 } from "three";
import type { Session } from "@/lib/tides-out/session";
import type { World } from "@/lib/tides-out/world";
import type { Mood } from "./look";

/** What the engine asks of a place, be it a sea bed or a land. */
export interface Scenery {
  readonly scene: Scene;
  readonly world: World;
  /** The light where she is. */
  readonly mood: Mood;
  /** How big she is. */
  size: number;
  /** 0 to 1: the whirl of the plug hole. */
  whirl: number;
  cut(x: number, z: number): void;
  update(
    dt: number,
    t: number,
    s: Session,
    eye: Vector3,
    way: Vector3,
    isShown: boolean
  ): void;
  dispose(): void;
}
