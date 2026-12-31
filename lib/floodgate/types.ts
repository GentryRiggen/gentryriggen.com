/**
 * What the parts of Floodgate say to each other. The rules are in `lib/`,
 * pure and with no picture; the engine draws a `Session`; React only says what
 * to do and shows what happened.
 */

/* ---------- the ground and what runs on it ---------- */

/** What the ground is made of, for its look and how fast water takes it. */
export const STUFF = {
  earth: 0,
  sand: 1,
  rock: 2,
  /** Lava gone hard. */
  basalt: 3,
  /** Piled up by the player. */
  heap: 4,
  /** Laid by the player; water hardly takes it. */
  stone: 5,
  grass: 6,
  red: 7,
} as const;
export type Stuff = (typeof STUFF)[keyof typeof STUFF];

/** Lists of N * N. Heights are world units. */
export interface Field {
  /** The top of the solid ground. */
  readonly ground: Float32Array;
  /** As it was when the valley opened: for the look and "put it back". */
  readonly first: Float32Array;
  /** Nothing digs or wears below this. */
  readonly bed: Float32Array;
  /** 0 runs away like dry sand, 1 never wears. */
  readonly hard: Float32Array;
  readonly stuff: Uint8Array;
  /** Depths, not levels. */
  readonly water: Float32Array;
  readonly lava: Float32Array;
  /** Earth carried in the water (a depth): makes it brown. */
  readonly silt: Float32Array;
  /** The water's speed, units a second. */
  readonly vx: Float32Array;
  readonly vz: Float32Array;
  /** 0 to 1: how wet the ground is, dries slowly. For the look. */
  readonly damp: Float32Array;
  /** 0 to 1: grass and flowers. Spreads by itself where it is damp. */
  readonly green: Float32Array;
}

export interface Source {
  readonly kind: "water" | "lava";
  readonly x: number;
  readonly z: number;
  readonly r: number;
  /** Volume a second at gate 1 (cubic units). */
  readonly rate: number;
}

/** Edges kept at a level, with waves if it has any. No sea: water runs off. */
export interface Sea {
  readonly level: number;
  /** Which edges are sea. */
  readonly sides: readonly ("north" | "south" | "east" | "west")[];
  readonly wave: { readonly height: number; readonly every: number } | null;
}

/* ---------- valleys ---------- */

export const VALLEY_IDS = ["creek", "canyon", "volcano", "beach"] as const;
export type ValleyId = (typeof VALLEY_IDS)[number];

export const MODES = ["play", "hold"] as const;
/** `hold`: build a dam, then see how many floods it holds. */
export type Mode = (typeof MODES)[number];

export const TOOLS = ["dig", "pile", "stone", "boom", "toy"] as const;
export type Tool = (typeof TOOLS)[number];

/** Everything that stands on the ground or floats. */
export const THING_IDS = [
  // Built things: the flood can lift them.
  "house",
  "shed",
  "barn",
  "windmill",
  "bridge",
  "fence",
  "outhouse",
  "tent",
  "beachhut",
  "sandcastle",
  "lighthouse",
  "jetty",
  "watertower",
  "signpost",
  // Grown things and stones.
  "oak",
  "pine",
  "palm",
  "cactus",
  "bush",
  "boulder",
  // Toys to drop in.
  "duck",
  "bathtub",
  "rowboat",
  "piano",
  "beachball",
  "barrel",
  "log",
  "canoe",
  "toilet",
  "gnome",
] as const;
export type ThingId = (typeof THING_IDS)[number];
export const TOY_IDS = [
  "duck",
  "bathtub",
  "rowboat",
  "beachball",
  "piano",
  "toilet",
  "barrel",
  "log",
  "canoe",
  "gnome",
] as const satisfies readonly ThingId[];
export type ToyId = (typeof TOY_IDS)[number];

/** How a kind of thing behaves. The list is `lib/floodgate/things.ts`. */
export interface ThingKind {
  /** Half its width on the ground, and its height, in world units. */
  readonly r: number;
  readonly h: number;
  /** Depth of water that lifts it off the ground. */
  readonly floatsAt: number;
  /** 0 sinks to the bottom and rolls, 1 rides high. */
  readonly buoyancy: number;
  /** Rooted: needs this much current as well as depth. 0 for a loose toy. */
  readonly grip: number;
}

export interface ThingPut {
  readonly kind: ThingId;
  readonly x: number;
  readonly z: number;
  /** Radians round. */
  readonly yaw?: number;
  readonly size?: number;
}

export const FIND_IDS = [
  "trex",
  "minecart",
  "mammoth",
  "pot",
  "submarine",
  "pharaoh",
  "rocket",
  "stonehead",
  "treasure",
  "anchor",
  "whale",
  "bottle",
] as const;
export type FindId = (typeof FIND_IDS)[number];

/**
 * Something buried. It is always really there: the engine draws it under the
 * ground, so digging or the river uncovers it for real.
 */
export interface Find {
  readonly id: FindId;
  readonly x: number;
  readonly z: number;
  /** Where its middle lies (y), and half its width. */
  readonly y: number;
  readonly r: number;
  readonly yaw: number;
}

/**
 * What the river (or lava) has to do. `drawn` is what stands there: it moves
 * once it is done (a wheel turns, a fountain plays, a lamp lights).
 */
export interface Goal {
  readonly id: string;
  readonly kind: "water" | "land";
  readonly drawn:
    | "wheel"
    | "fountain"
    | "pond"
    | "field"
    | "oasis"
    | "moat"
    | "lamp"
    | "steps"
    | "rockpool";
  readonly x: number;
  readonly z: number;
  readonly r: number;
  /** water: this deep for a second or two. land: ground up to this height. */
  readonly need: number;
}

export interface Look {
  readonly grass: number;
  readonly dry: number;
  readonly earth: number;
  readonly rock: number;
  readonly sand: number;
  readonly shallow: number;
  readonly deep: number;
  readonly skyTop: number;
  readonly skyLow: number;
  readonly sun: number;
  /** Radians: where the sun is. */
  readonly sunYaw: number;
  readonly sunHigh: number;
}

export interface Ground {
  readonly ground: number;
  readonly bed: number;
  readonly hard: number;
  readonly stuff: Stuff;
}

export interface Valley {
  readonly id: ValleyId;
  readonly name: string;
  /** Pure: the same place always gives the same ground. */
  shape(x: number, z: number): Ground;
  readonly look: Look;
  readonly sources: readonly Source[];
  readonly sea: Sea | null;
  readonly goals: readonly Goal[];
  readonly finds: readonly Find[];
  readonly things: readonly ThingPut[];
  /** The gate itself, drawn where the river comes in; it faces `yaw`. */
  readonly gate: {
    readonly x: number;
    readonly z: number;
    readonly yaw: number;
  };
  readonly view: {
    readonly yaw: number;
    readonly pitch: number;
    readonly far: number;
    readonly x: number;
    readonly z: number;
  };
  /** Hold it!: the houses to keep dry are the `house` things here. */
  readonly hold: {
    readonly town: {
      readonly x: number;
      readonly z: number;
      readonly r: number;
    };
    /** Earth to build with, in cubic units. */
    readonly earth: number;
    /** What each flood adds to the river, over gate 1. */
    readonly step: number;
  };
}

/* ---------- a game going on ---------- */

/** Shut, a river, a FLOOD. */
export type Gate = 0 | 1 | 2;

export interface Thing {
  readonly n: number;
  readonly kind: ThingId;
  readonly size: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  /** Radians, how it leans. */
  pitch: number;
  roll: number;
  spin: number;
  /** fixed: as put. loose: the water has it. gone: over the edge. */
  state: "fixed" | "loose" | "gone";
}

export interface GoalNow {
  readonly goal: Goal;
  /** 0 to 1; stays at 1 once done. */
  part: number;
  isDone: boolean;
}

export interface FindNow {
  readonly find: Find;
  /** 0 to 1: how much of it shows. */
  shown: number;
  isFound: boolean;
}

export interface Hold {
  stage: "build" | "flood" | "over";
  earthLeft: number;
  /** The flood that is coming down now, from 1. */
  flood: number;
  /** Floods held. */
  held: number;
  /** Seconds left of this one. */
  left: number;
}

export interface Session {
  readonly valley: Valley;
  readonly mode: Mode;
  readonly field: Field;
  t: number;
  gate: Gate;
  readonly goals: GoalNow[];
  readonly finds: FindNow[];
  readonly things: Thing[];
  hold: Hold | null;
  /** The next toy the toy tool drops. */
  toy: ToyId;
  /** How hard the water is running anywhere, 0 to 1, eased: for the sound. */
  rush: number;
}

/** `x`, `z`: where on the map. */
export type SessionEvent =
  | { readonly kind: "goal"; readonly goal: Goal }
  | { readonly kind: "awake" }
  | { readonly kind: "find"; readonly find: Find }
  /** A dam gave way. `size` 0 to 1. */
  | {
      readonly kind: "burst";
      readonly x: number;
      readonly z: number;
      readonly size: number;
    }
  | { readonly kind: "boom"; readonly x: number; readonly z: number }
  | { readonly kind: "steam"; readonly x: number; readonly z: number }
  /** Something was lifted off its place, or fell in. */
  | {
      readonly kind: "afloat" | "splash" | "over-the-edge";
      readonly thing: ThingId;
      readonly x: number;
      readonly z: number;
    }
  | { readonly kind: "dug" | "piled"; readonly x: number; readonly z: number }
  | { readonly kind: "no-earth" }
  | { readonly kind: "wave"; readonly size: number }
  | { readonly kind: "flood"; readonly n: number }
  | { readonly kind: "held"; readonly n: number }
  | { readonly kind: "hold-over"; readonly held: number };
