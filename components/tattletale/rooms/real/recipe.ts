import type { Shown } from "../../inside/engine/look";
import type { Lamp } from "./lamps";
import type { Lens } from "./post";

/**
 * What one place tells this look about itself. Gran's living room is
 * `gran.ts`; another place writes one of these, bakes its own folder
 * (scripts/tattletale-rooms) and gets the same light, glass and lens:
 * `makeLook(recipe)`.
 */
export interface Recipe {
  /** The folder it was packed into, with a slash at the end. */
  base: string;
  /** Which bake they are of (bake.ts, written by pack.mjs). */
  bake: string;
  /** Names of its .ktx2 pictures. `light` is the lightmap. */
  pictures: readonly string[];
  /** What each material the bake names is made of. `kinds` is every thing. */
  stuff: Readonly<Record<string, Stuff>>;
  /** What shines by itself. */
  glows: Readonly<Record<string, Glow>>;
  /** Bulbs behind cloth (a glow with `isShade`): where, and how wide. */
  bulbs?: readonly Vec4[];
  /** One to twelve. What can move is lit by these, and throws their shadows. */
  lamps: readonly Lamp[];
  /** Could that thing get in that lamp's way? Anything that never says no. */
  isNear?(lamp: number, x: number, radius: number): boolean;
  /** Towards the moon. */
  moon: Vec;
  /** Its shadow picture: half as wide, half as tall, and how deep, round
   * where its lamp (`sun`) looks. */
  moonBox?: { wide: number; tall: number; deep: number };
  /** Lamps whose glow hangs in the air, and how much. */
  haze: readonly (readonly [lamp: number, much: number])[];
  beam: Beam;
  /**
   * x, y of the foot, z, how wide, how tall, any number, and the wall it goes
   * with when that is taken away.
   */
  flames: readonly (readonly [
    x: number,
    y: number,
    z: number,
    wide: number,
    tall: number,
    seed: number,
    wall?: string,
  ])[];
  /** Warm breath from a cup. */
  steam?: { at: Vec; wide: number; tall: number };
  /** The colour of the light that flickers, and how much, beside Gran's fire. */
  fire: Vec;
  flicker?: number;
  /**
   * Which parts of the bake go with each wall the rules know: "far", "near",
   * "west", "east", "ceiling" and any wall's own id. A part whose name begins
   * with "outside" is only there for whoever looks in from there.
   */
  walls: Readonly<Record<string, readonly string[]>>;
  /** Parts that are flat pictures of outside: gone when a wall is. */
  views?: readonly string[];
  exposure: number;
  /**
   * Where whoever seeks is always on the move, and big: their shadows, and the
   * things', are of rough copies, and so many lamps have theirs drawn again in
   * one picture; the others have their turn in the next.
   */
  lampsAtOnce?: number;
  /** With a wall gone: the night's own light from there, and its dark. */
  open?: { fill: Vec; night: Vec };
  /** What sort of lens for what sort of picture, where it isn't the usual. */
  lens?: Partial<Record<Shown["as"], Lens>>;
  /** West of x = 0 is another room: no reflections bent to this one's walls. */
  hasHall?: boolean;
  /**
   * More .glb files of the folder: whoever seeks here, say. `look.extra(name)`
   * has one, in the room's own light with `look.material(stuff)`.
   */
  extras?: readonly string[];
  /** Strings of fairy lights, if there are any: see room.json. */
  strings?: number;
}

type Vec = readonly [number, number, number];
type Vec4 = readonly [number, number, number, number];

/** Moonlight to be seen in the air. */
export interface Beam {
  /**
   * GLSL: `float pane(vec3 p)`, 0 to 1, whether the moon reaches p through a
   * window. Anywhere that it can't, such as outside, it must say 0. It may use
   * `uMoon`, and may not name anything h, noise, lamp, viewZ or viewAt.
   */
  pane: string;
  color: Vec;
  /** How far to look for it, in metres. */
  far: number;
  motes: number;
  /** Where the next mote of dust goes. */
  mote(dice: () => number): Vec;
}

export interface Stuff {
  color?: [number, number, number];
  map?: string;
  normal?: string;
  orm?: string;
  rough?: number;
  roughMul?: number;
  metal?: number;
  bump?: number;
  repeat?: [number, number];
  sheen?: boolean;
  cutout?: boolean;
  double?: boolean;
  /** Its faces turn only one way: both of a leaf's are there. */
  oneSided?: boolean;
  /** Too rough to mirror anything: cheaper to draw. */
  matte?: boolean;
}

export interface Glow {
  color: [number, number, number];
  power: number;
  map?: string;
  /** Cloth with a bulb behind it. */
  isShade?: boolean;
}
