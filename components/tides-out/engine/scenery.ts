import type { Scene, Vector3 } from "three";
import type { JobKind } from "@/lib/tides-out/ids";
import type { Session } from "@/lib/tides-out/session";
import type { World } from "@/lib/tides-out/world";
import type { Mood } from "./look";

/** What the engine asks of a place, be it a sea bed or a land. */
export interface Scenery {
  readonly scene: Scene;
  readonly world: World;
  /** The light where she is. */
  readonly mood: Mood;
  /** She bobs in her rubber ring. */
  isAfloat: boolean;
  /** How big she is. */
  size: number;
  /** 0 to 1: the whirl of the plug hole. */
  whirl: number;
  /** Where the arrow over the buggy points, or null. */
  goal: Vector3 | null;
  setStars(starsOf: (kind: JobKind) => number): void;
  cut(x: number, z: number): void;
  update(
    dt: number,
    t: number,
    s: Session,
    eye: Vector3,
    way: Vector3,
    awake: number,
    isShown: boolean
  ): void;
  dispose(): void;
}
