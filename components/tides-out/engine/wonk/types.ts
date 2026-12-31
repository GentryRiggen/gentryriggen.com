import type { Object3D } from "three";
import type { Drive } from "@/lib/tides-out/drive";
import type { WonkState } from "@/lib/tides-out/wonk";
import type { Stock } from "../stock";

/** What the car is standing on, sitting in or being carried by. */
export interface WonkView {
  /** In the scene, at the world's own place (not hung on the car). */
  root: Object3D;
  /** Parts of the car not to be seen meanwhile. */
  hides: readonly ("wheels" | "body" | "driver")[];
  /** Every frame. `put` moves the car's body from where it would be drawn:
   *  up, turned (radians: nose up, lean, spin) and squashed (1 is not). */
  update(
    d: Drive,
    state: WonkState,
    dt: number,
    t: number,
    ground: (x: number, z: number) => number,
    put: WonkPose
  ): void;
  dispose(): void;
}
/** Set afresh to nothing before each update. */
export interface WonkPose {
  up: number;
  pitch: number;
  roll: number;
  yaw: number;
  /** Along, up, across. */
  sx: number;
  sy: number;
  sz: number;
}
export type MakeWonk = (stock: Stock) => WonkView;
