import type { QualityTier } from "@/lib/shipwreck/playback";
import type { Opening, ShipSpec } from "@/lib/shipwreck/ships/types";
import type { HullModel } from "@/lib/shipwreck/sim/geometry";
import type { SimFrame, SimTrack } from "@/lib/shipwreck/sim/track";
import type { SceneRuntime } from "../runtime";

/**
 * The damage effects' shared frame and points buffer (`DamageFx.tsx`):
 * what the sim is doing made visible as water and wreckage (the holes'
 * jets, each hit's burst, air bursting out, her wake and bow wave, the
 * whirl where she goes under). Each effect is a class in this folder with
 * `update(f, out)`: it reads the frame (never the sim's state, never
 * writing to the track) and pushes particles into `out`, allocating
 * nothing per frame. All of them share ONE blended points draw.
 */

/** What one frame of the damage effects reads (filled in place). */
export interface DamageFxFrame {
  spec: ShipSpec;
  hull: HullModel;
  track: SimTrack;
  /** The sim frame at the shown time (`runtime.frame`). */
  frame: SimFrame;
  /** Shown seconds after the first event (seeking moves it). */
  t: number;
  /** Wall-clock seconds (droplets' motion; not the story's time). */
  wall: number;
  /**
   * Wall seconds counted only while the run plays (1.53): her wake and
   * bow wave run on it, so they stand still with her when paused.
   */
  played: number;
  /** Wall seconds since the last frame (clamped to 0.1). */
  dt: number;
  quality: QualityTier;
  /** prefers-reduced-motion: slower, calmer particles; no shake. */
  reducedMotion: boolean;
  /** A daylit scene (brighter, whiter water) or a night one. */
  day: boolean;
  /** This run's hull openings (the store's `openings`). */
  openings: readonly Opening[];
  /** A torpedo ship's hit times (the store's `hits`). */
  hits: readonly number[];
  /** The sea's surface height (three y) at a three.js (x, z); 0 if calm. */
  seaY: (x: number, z: number) => number;
  /** Read only: `broken`, `wake`, `rammer`, `shipGone`, `ice`. */
  runtime: SceneRuntime;
}

/** Points per effect by tier (they share one buffer: `FX_POOL`). */
export const FX_BUDGET: Record<
  QualityTier,
  { jets: number; hits: number; air: number; wake: number; whirl: number }
> = {
  high: { jets: 600, hits: 500, air: 300, wake: 500, whirl: 400 },
  medium: { jets: 380, hits: 300, air: 180, wake: 300, whirl: 240 },
  low: { jets: 150, hits: 120, air: 70, wake: 120, whirl: 100 },
};

/**
 * A point pushed with a negative size is foam lying flat on the water: the
 * shader squashes it this many times (a streak, wider than tall).
 */
export const FLAT_SQUASH = 3.5;

/** The buffer's size: every effect's high-tier budget, and the drops where
 *  people land (`peopleSplash.ts`). */
export const FX_POOL = 2600;

/**
 * The shared points buffer: position (3), colour + alpha (4) and size
 * (world metres, scaled by distance in the shader) per point. A negative
 * size lays it flat on the water (`FLAT_SQUASH`, `pushFlat`). Colour over
 * 1 (up to 2) is light of her own: at night the part over 1 is added
 * undimmed (foam lit by her lamps), by day it is white.
 */
export class FxBuffer {
  readonly P: Float32Array;
  readonly C: Float32Array;
  readonly S: Float32Array;
  n = 0;
  constructor(readonly pool: number) {
    this.P = new Float32Array(pool * 3);
    this.C = new Float32Array(pool * 4);
    this.S = new Float32Array(pool);
  }
  /** Adds one point; false (and nothing written) once the buffer is full. */
  push(
    x: number,
    y: number,
    z: number,
    r: number,
    g: number,
    b: number,
    a: number,
    size: number
  ): boolean {
    const n = this.n;
    if (n >= this.pool) return false;
    this.P[n * 3] = x;
    this.P[n * 3 + 1] = y;
    this.P[n * 3 + 2] = z;
    this.C[n * 4] = r;
    this.C[n * 4 + 1] = g;
    this.C[n * 4 + 2] = b;
    this.C[n * 4 + 3] = a;
    this.S[n] = size;
    this.n = n + 1;
    return true;
  }
  /** `push` for foam lying flat on the water (a streak). */
  pushFlat(
    x: number,
    y: number,
    z: number,
    r: number,
    g: number,
    b: number,
    a: number,
    size: number
  ): boolean {
    return this.push(x, y, z, r, g, b, a, -Math.abs(size));
  }
}

/** A fixed hash in [0, 1) (no `Math.random`: the same frame looks the same). */
export function fxHash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** One damage effect: built once per ship, updated every frame. */
export interface DamageEffect {
  update(f: DamageFxFrame, out: FxBuffer): void;
}
