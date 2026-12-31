import { Group, type Scene } from "three";
import { paceOf, type Drive } from "@/lib/tides-out/drive";
import { ease } from "@/lib/tides-out/math";
import type { WonkId, WonkState } from "@/lib/tides-out/wonk";
import type { CarView } from "../car";
import type { Specks } from "../fx";
import type { Stock } from "../stock";
import { LooseWheels } from "./wheels";
import type { WonkPose, WonkView } from "./types";
import { WONK_VIEWS } from "./index";

/** Whatever the car is instead of a car: drawn, changed and put away. */
export class Wonky {
  readonly group = new Group();
  private view: WonkView | null = null;
  private of: WonkState | null = null;
  private readonly wheels = new LooseWheels();
  private readonly put = {
    up: 0,
    pitch: 0,
    roll: 0,
    yaw: 0,
    sx: 1,
    sy: 1,
    sz: 1,
    back: 0,
    below: 0,
    size: 1,
  };
  /** How far over the ground she is held, eased: the camera looks up too. */
  up = 0;
  /** And how much further off it goes. */
  back = 0;
  /** How far down it has to look as well. */
  below = 0;

  constructor(
    private readonly stock: Stock,
    private readonly specks: Specks,
    private readonly car: CarView
  ) {}

  get id(): WonkId | null {
    return this.of?.id ?? null;
  }
  get hasBody(): boolean {
    return !this.view?.hides.includes("body");
  }
  get hasWheels(): boolean {
    return !this.view?.hides.includes("wheels");
  }

  /** After `car.update`: it moves what that has drawn. */
  update(
    d: Drive,
    state: WonkState | null,
    dt: number,
    t: number,
    ground: (x: number, z: number) => number
  ): void {
    if (state !== this.of) this.change(state, d);
    const { view, put, car } = this;
    if (view && state) {
      Object.assign(put, NOTHING);
      put.size = car.size;
      view.update(d, state, dt, t, ground, put as WonkPose);
      car.hides = view.hides;
      car.place(put, d.ride !== null);
      view.hold?.(car.root, d, state, dt, t, ground);
    }
    this.up += ((view ? put.up : 0) - this.up) * ease(5, dt);
    this.back += ((view ? put.back : 0) - this.back) * ease(2, dt);
    this.below += ((view ? put.below : 0) - this.below) * ease(4, dt);
    this.wheels.update(dt, ground);
  }

  private change(state: WonkState | null, d: Drive): void {
    const had = this.hasWheels;
    if (this.view) {
      this.group.remove(this.view.root);
      this.view.dispose();
    }
    this.of = state;
    this.view = state
      ? WONK_VIEWS[state.id](this.stock, { specks: this.specks, car: this.car })
      : null;
    if (this.view) this.group.add(this.view.root);
    this.car.hides = this.view?.hides ?? [];
    if (had && !this.hasWheels) {
      this.wheels.drop(this.car, d);
      if (this.wheels.mesh) this.group.add(this.wheels.mesh);
    }
    this.car.thump(paceOf(d) > 5 ? 0.8 : 0.4);
  }

  into(scene: Scene): void {
    scene.add(this.group);
  }

  dispose(): void {
    this.view?.dispose();
    this.view = null;
    this.wheels.clear();
  }
}
const NOTHING = {
  up: 0,
  pitch: 0,
  roll: 0,
  yaw: 0,
  sx: 1,
  sy: 1,
  sz: 1,
  back: 0,
  below: 0,
};
