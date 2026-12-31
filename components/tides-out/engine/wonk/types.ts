import type { Object3D } from "three";
import type { Drive } from "@/lib/tides-out/drive";
import type { WonkState } from "@/lib/tides-out/wonk";
import type { CarView } from "../car";
import type { Specks } from "../fx";
import type { Stock } from "../stock";

/** What the car is standing on, sitting in or being carried by. */
export interface WonkView {
  /** In the scene, at the world's own place (not hung on the car). */
  root: Object3D;
  /** Parts of the car not to be seen meanwhile; read every frame, so it may
   *  change. With no wheels to be seen there are no tyre marks either. */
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
  /** After `update`, with the car where `put` has it (its matrix is up to
   *  date): for hips, hands and whatever else has to stay fixed to it. */
  hold?(
    car: Object3D,
    d: Drive,
    state: WonkState,
    dt: number,
    t: number,
    ground: (x: number, z: number) => number
  ): void;
  dispose(): void;
}
/** Set afresh to nothing before each update. */
export interface WonkPose {
  /** World lengths over where she would be drawn (on a loop: away from the
   *  track). */
  up: number;
  pitch: number;
  roll: number;
  yaw: number;
  /** Along, up, across. */
  sx: number;
  sy: number;
  sz: number;
  /** The camera this much further off and up, for something big. */
  back: number;
  /** Keep this much under her in the picture too: whoever is running about
   *  down there, waiting to catch her. */
  below: number;
  /** To read, not to set: how many times the buggy she is just now (0.45
   *  to 3.4: boxes make her giant or tiny). Scale what you draw by it. */
  readonly size: number;
}
/** What there is to draw with besides the stock. */
export interface WonkKit {
  specks: Specks;
  /** `car.tall` and `car.reach`: how high and long she is, before `size`. */
  car: CarView;
}
export type MakeWonk = (stock: Stock, kit: WonkKit) => WonkView;
