import type { BufferGeometry, Object3D } from "three";
import type { CarId } from "@/lib/tides-out/cars";

/**
 * What a car is made of. Lengths as everywhere on the sea bed: the dune buggy
 * is 9 long, 7 wide and 5.5 high. A car faces +x, its wheels touch y = 0 and
 * its middle is over 0, 0.
 *
 * PAINT is what the player colours. Give a part one of these three exact
 * colours and it takes the paint, pattern and finish picked in the garage
 * (the paint shader finds them again by colour, so never tint, shade or
 * blend a part that wears one). Everything else keeps its own colour.
 */
export const PAINT = {
  /** The bodywork: takes the first colour, the pattern and the finish. */
  main: 0xff00ff,
  /** Second colour, plain: arches, bumpers, trim. */
  trim: 0x00ffff,
  /** Glass: dark and shiny, whatever the paint. */
  glass: 0x0000ff,
  /** The shop's (engine/shop): rims in their own colour, carbon fibre, and
   *  polished metal that mirrors the sky. */
  rim: 0x00ff00,
  carbon: 0xff0000,
  chrome: 0xffff00,
} as const;

export type At = [x: number, y: number, z: number];

export interface WheelAt {
  /** The hub's middle is at y = r. */
  x: number;
  z: number;
  /** Radius and width of the tyre as the car was drawn. */
  r: number;
  w: number;
  isFront: boolean;
}

export interface CarModel {
  /** position, normal, color. No wheels, driver, roof thing, lamps or flames. */
  body: BufferGeometry;
  /** Unlit: neon, screens, lava. Its own colours. */
  glow?: BufferGeometry;
  /** Headlamps in their own shape, unlit, instead of `lamps` balls. */
  lamps?: BufferGeometry;
  /** Tail lamps lit up: only there while she slows down. */
  brakes?: BufferGeometry;
  /** Windows you can see in through: position and normal only. */
  glass?: BufferGeometry;
}

/** What she is doing, as her moving parts are told it. */
export interface Motion {
  /** Seconds, going on for ever. */
  t: number;
  /** Strides taken: it stands still when she does. */
  beat: number;
  /** 0 standing, 1 on her way. */
  going: number;
  isAir: boolean;
  /** On the turbo. */
  isOn: boolean;
}
/** A leg, a wing, a spark: drawn on its own, so that it can move. */
export interface Mover {
  name: string;
  /** What it turns about: 0, 0, 0 of what `build` makes. */
  at: At;
  build: () => { body?: BufferGeometry; glow?: BufferGeometry };
  /** Sets where it is from how things are, not from where it was. It may be
   *  turned, moved and scaled (0: not there); its place on her is kept. */
  move: (o: Object3D, m: Motion) => void;
}

export interface CarSpec {
  id: CarId;
  build: () => CarModel;
  /** None for one that floats. */
  wheels: readonly WheelAt[];
  /** Where the driver sits (their foot), and how big: 1 suits the buggy. */
  seat: { at: At; size: number };
  /** Where the thing on the roof stands. */
  roof: At;
  /** Where wings, jets and tails go: on the back, high up. */
  back: At;
  /** Where a bull bar, drill or moustache goes: the front, in the middle. */
  nose: At;
  /** Headlamps: a pale ball of this size is put at each. */
  lamps: readonly { at: At; r: number }[];
  /** Flames come out here, backwards. */
  pipes: readonly At[];
  /** Blue and red lights on the roof that flash when it honks. */
  beacons?: readonly { at: At; color: number; r?: number }[];
  movers?: readonly Mover[];
  /** How she carries herself with no wheels, instead of hovering. */
  gait?: (m: Motion) => { up: number; pitch: number; roll: number };
  /** A real car: its shiny paint is as deep as a showroom's. */
  isReal?: boolean;
}
