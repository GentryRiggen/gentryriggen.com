import type { Group, Material, Object3D, Texture, Vector3 } from "three";
import type { BufferGeometry, WebGLRenderer } from "three";
import type { Deck, LandWorld } from "@/lib/tides-out/lands";
import type { ToyId } from "@/lib/tides-out/cars";
import type { LandsGot } from "@/lib/tides-out/progress";
import type { Session } from "@/lib/tides-out/session";
import type { Specks } from "../fx";
import type { SeaLook } from "../look";
import type { Stock } from "../stock";

/** A model as the lands have them: what is lit, what glows, what is glass. */
export interface LandModel {
  body: BufferGeometry;
  glow?: BufferGeometry;
  glass?: BufferGeometry;
}
export type Stuff = "dull" | "satin" | "track" | "shiny" | "gold";

/** How a land looks: one file each beside this one. */
export interface LandLook {
  /** The light, and the sky unless there is a `backdrop`. */
  sky: SeaLook;
  /** 0: no haze at all. */
  haze: number;
  /** A sky of its own, in place of the sea's. Moved with the eye. */
  backdrop?(noise: Texture): Backdrop;
  /** What the ground and the decks are made of (world places, no uv). */
  ground(noise: Texture): Material;
  /** A deck's shape, its top at y = 0 in the middle, facing +x; the plain
   *  slab with a ragged underside is `slab` in gear.ts. */
  deck(deck: Deck, i: number): BufferGeometry;
  /** Two paints for the ramps. */
  ramps: readonly [number, number];
  /** Every id the land's things have, unless it is a toy or the ufo. */
  models: Readonly<Record<string, () => LandModel>>;
  /** What each is made of: satin, if left out. */
  stuff?: Readonly<Record<string, Stuff>>;
  /** Toys in this land's own clothes: the same size and weight as ever. */
  toys?: Partial<Readonly<Record<ToyId, () => LandModel>>>;
  /** The gnomes who cheer, wearing whatever they wear here. */
  gnome?: () => LandModel;
  /** What its pearls look like: about its middle. */
  pearl?: () => LandModel;
  /** Anything else to draw: called once for each scene. */
  extra?(o: Extra): LandExtra;
}
export interface Backdrop {
  root: Object3D;
  update(t: number, eye: Vector3): void;
  dispose(): void;
}
export interface Extra {
  into: Group;
  world: LandWorld;
  stock: Stock;
  specks: Specks;
  renderer: WebGLRenderer;
  font: string;
}
/** Her, for whatever sits on her roof. */
export interface LandCar {
  readonly root: Group;
  /** The top of the roof. */
  readonly tall: number;
}
export interface LandExtra {
  update(dt: number, t: number, s: Session, car: LandCar | null): void;
  /** What she has won so far: when it is first drawn, and when it changes. */
  setLands?(lands: LandsGot): void;
  dispose(): void;
}
