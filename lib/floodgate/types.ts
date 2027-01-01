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

export const MODES = ["play", "years", "dare"] as const;
/**
 * `years`: the game. A fresh valley, and its town to keep dry for six years
 * (`years/`). `play`: just digging, in one of the four. `dare`: one small
 * puzzle in the valley, scored in swipes.
 */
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
  // What a town that does well puts up (`towns/`).
  "bakery",
  "shop",
  "stall",
  "school",
  "museum",
  "clocktower",
  "bandstand",
  "bigwheel",
  "greenhouse",
  "lamppost",
  "washing",
  "picnic",
  "statue",
  "slide",
  "kite",
  "balloon",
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
  // On its rock in the moat (flood years).
  "castle",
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
  /** It lies on its two ends, whatever is dug between them, and the player may
   * put it somewhere else. */
  readonly isSpan?: true;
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
  /** Seconds of enough water that wake it, where a wave going by won't do. */
  readonly takes?: number;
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
  /** How big things, folk and the hand are here; 1 if not said. */
  readonly scale?: number;
  /** Pure: the same place always gives the same ground. */
  shape(x: number, z: number): Ground;
  readonly look: Look;
  readonly sources: readonly Source[];
  /** How big the wave of a full tank is here; 1, if it isn't said. */
  readonly tank?: number;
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
  /** Where its houses stand: a wish to keep them dry is about these. */
  readonly town: Spot;
}

/* ---------- dares ---------- */

export interface Spot {
  readonly x: number;
  readonly z: number;
  readonly r: number;
}

/** One thing a dare wants. The rules tell by the field and the things alone. */
export type Want =
  /** This goal of the valley is awake. */
  | { readonly kind: "goal"; readonly id: string }
  /** Water (or lava) at least `need` deep on average here, for a second. */
  | {
      readonly kind: "fill";
      readonly at: Spot;
      readonly need: number;
      readonly of?: "lava";
    }
  /** The thing the dare put down as `tag` gets here, or over the edge. */
  | {
      readonly kind: "carry";
      readonly tag: string;
      readonly to: Spot | "edge";
    }
  /** At least this many of the valley's houses, sheds and so on set afloat. */
  | { readonly kind: "afloat"; readonly of: ThingId; readonly n: number }
  /** The dam the dare built gives way. */
  | { readonly kind: "burst" }
  /** This many waves of the sea have come in, and nothing is spoiled. */
  | { readonly kind: "waves"; readonly n: number }
  | { readonly kind: "find"; readonly id: FindId };

/** What spoils a dare. Few have one. */
export type Mustnt =
  | {
      readonly kind: "wet";
      readonly at: Spot;
      readonly name: string;
      /** It is the lava that must not get there; water may. */
      readonly of?: "lava";
    }
  | { readonly kind: "lose"; readonly tag: string; readonly name: string };

export interface Dare {
  /** `creek-1` to `beach-6`: saved, so never changed or used again. */
  readonly id: DareId;
  readonly valley: ValleyId;
  /** Two to four words, for its sign. */
  readonly name: string;
  /** What to do, in one short sentence. Also what is said. */
  readonly ask: string;
  /** Lays its own dams, trenches and lakes on the fresh valley. */
  readonly land?: (field: Field) => void;
  /** Put down besides (or, with `isBare`, instead of) the valley's things. */
  readonly things?: readonly (ThingPut & { readonly tag?: string })[];
  readonly isBare?: boolean;
  readonly tools: readonly Tool[];
  /** The lever as it opens, and whether the player may move it. */
  readonly gate: Gate;
  readonly isGateFixed?: boolean;
  /** How full the tank is as it opens, 0 to 1. */
  readonly tank?: number;
  readonly wants: readonly Want[];
  readonly mustnt?: readonly Mustnt[];
  /** Swipes (blasts and toys too, pulls of the lever not) for three drops. */
  readonly par: number;
  /** Its sign stands here, if what it wants has no place: a dam, the way out. */
  readonly mark?: { readonly x: number; readonly z: number };
  /** Where to look as it opens; else the whole block. */
  readonly look?: {
    readonly x: number;
    readonly z: number;
    readonly near: number;
  };
}

export type DareId = `${ValleyId}-${1 | 2 | 3 | 4 | 5 | 6}`;
/** Three for par or better, two up to two over, one for doing it at all. */
export type Drops = 1 | 2 | 3;

export interface DareNow {
  readonly dare: Dare;
  stage: "on" | "won" | "lost";
  swipes: number;
  /** For each of `dare.wants`, 0 to 1. */
  readonly parts: number[];
  /** Once lost: what spoiled it. */
  why: string | null;
}

/* ---------- help from the town (the flood years) ---------- */

/** One is picked of three after every flood held. */
export const BOON_IDS = [
  /** A cartload of earth. */
  "cart",
  /** Stone costs no more than earth from now on. */
  "masons",
  /** The houses stand more water. */
  "sandbags",
  /** Piled earth wears far slower. */
  "clay",
  /** Water in town is pumped out: longer before it counts as wet. */
  "pumps",
  /** Digging gives twice the earth. */
  "spade",
] as const;
export type BoonId = (typeof BOON_IDS)[number];

/* ---------- the town ---------- */

/** 0 nobody, 1 hamlet, 2 village, 3 town, 4 grand town, 5 not one bed free. */
export type Rank = 0 | 1 | 2 | 3 | 4 | 5;

/** What a wish asks of the valley. All of it is done with the usual tools. */
export type Ask =
  /** Water this deep on average, for two seconds. */
  | { readonly kind: "fill"; readonly at: Spot; readonly need: number }
  /** Water nearly all the way round, between `inner` and `at.r`, and dry
   * inside. */
  | {
      readonly kind: "ring";
      readonly at: Spot;
      readonly inner: number;
      readonly need: number;
    }
  /** The ground this much higher than it was, on average. */
  | { readonly kind: "hill"; readonly at: Spot; readonly need: number }
  /** This toy comes to rest or swims here. */
  | {
      readonly kind: "toy";
      readonly toy: ToyId;
      readonly at: Spot;
      readonly isAfloat?: boolean;
    }
  /** A big tank let go, and no house with wet feet till it has gone by. */
  | { readonly kind: "dry"; readonly at: Spot };

export interface Wish {
  /** `creek-kite`: saved, so never changed or used again. */
  readonly id: string;
  /** One short sentence: shown, and said. */
  readonly ask: string;
  /** What is written once it is granted. */
  readonly thanks: string;
  readonly wants: Ask;
  /** Only once this place is awake on the land as it lies. */
  readonly after?: string;
  /** Put up where it was granted. */
  readonly things: readonly ThingPut[];
}

export interface Gift {
  /** What it did for the town, in a few words: "Flour. The bakery opens." */
  readonly brings: string;
  readonly things: readonly ThingPut[];
}

/** How one valley's town grows. `lib/floodgate/towns/`. */
export interface TownPlan {
  /** Its middle, for the camera and for the folk. */
  readonly at: Spot;
  /** Where the road comes in, at the edge of the map: new folk walk in here. */
  readonly road: { readonly x: number; readonly z: number };
  /** By goal id. */
  readonly goals: Readonly<Record<string, Gift>>;
  /** For the first thing dug up, the second, the third. */
  readonly finds: readonly Gift[];
  /** What goes up as it becomes a hamlet, village, town, grand town, full. */
  readonly ranks: readonly [Gift, Gift, Gift, Gift, Gift];
  /** In the order they are asked for. */
  readonly wishes: readonly Wish[];
}

/** What a player has done for a town, ever. */
export interface TownHad {
  readonly goals: readonly string[];
  readonly wishes: readonly string[];
  /** Things dug up in this valley. */
  readonly finds: number;
  /** Drops won in its dares. */
  readonly drops: number;
  /** The most floods held. */
  readonly held: number;
}

export interface WishNow {
  readonly wish: Wish;
  /** 0 to 1. */
  part: number;
}

export interface TownNow {
  readonly plan: TownPlan;
  /** Grows as the session goes on. */
  had: TownHad;
  /** How many live there, and what that makes it. */
  folk: number;
  rank: Rank;
  /** The one thing they ask for now. */
  wish: WishNow | null;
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
  /** `Session.t` when the town put it up; it rises from then. Not set: it was
   * always there. */
  bornAt?: number;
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

/** How a flood comes: all at once, for a long time, or twice. */
export const FLOOD_KINDS = ["wave", "long", "two"] as const;
export type FloodKind = (typeof FLOOD_KINDS)[number];

/** Somebody's house, or a bakery, or a school with a flat over it. */
export interface Home {
  readonly thing: ThingId;
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly folk: number;
  /** Water got in during this flood. */
  isWet: boolean;
}

/**
 * What somebody in town needs of the river, besides dry feet: water in the
 * pond, over the wheel, on the field; or a bridge that is still there. Each
 * town has each of them once at most. Saved, so append only.
 */
export const WANT_IDS = [
  "pond",
  "wheel",
  "fountain",
  "field",
  "moat",
  "oasis",
  "bridge",
] as const;
export type WantId = (typeof WANT_IDS)[number];

export interface YearWant {
  readonly id: WantId;
  /** The bridge can be put somewhere else. */
  x: number;
  z: number;
  /** 0 to 1: how far it is met in this flood; under 0, it is lost. */
  part: number;
  /** In the last flood, or this one so far. */
  isMet: boolean;
  /** It came this year. */
  isNew: boolean;
}

/** Somebody who would move in, where, and what comes with them. */
export interface Offer {
  /** What they build, and keep dry; null: it is the river they want. */
  readonly thing: ThingId | null;
  readonly want: WantId | null;
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly folk: number;
  readonly boon: BoonId;
}

/** Drops for one flood; none is a year gone by all the same. */
export type YearDrops = 0 | Drops;

export interface Years {
  readonly seed: number;
  /** From 1. */
  year: number;
  /**
   * build: the gate is shut, nothing moves. flood: watch. seen: it has gone by,
   * and there is a score. grow: where does the next one build? end: all the
   * years are over.
   */
  stage: "build" | "flood" | "seen" | "grow" | "end";
  flood: FloodKind;
  /** Seconds left of it, and how long it is in all. */
  left: number;
  lasts: number;
  /** In cubic units; `cart`: what there was this year to begin with. */
  earthLeft: number;
  cart: number;
  /** Floods let go this year, and how many of them got a home wet. */
  tries: number;
  wet: number;
  readonly homes: Home[];
  readonly wants: YearWant[];
  /** Who came because the river did what was wanted. */
  thanks: number;
  /** The last flood's drops, each with its reason. */
  got: {
    readonly isDry: boolean;
    /** Every want is met. */
    readonly isAsked: boolean;
    readonly isSpare: boolean;
    /** So many more move in for the wants that were met. */
    readonly more: number;
  } | null;
  /** The years before this one. */
  readonly past: YearDrops[];
  offers: readonly Offer[] | null;
  readonly boons: BoonId[];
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
  /** Set in `years` mode. */
  years: Years | null;
  /** Set in `dare` mode. */
  dare: DareNow | null;
  /** A dare has none; in the flood years it is who lives there, and no more. */
  town: TownNow | null;
  /** 0 to 1: how much river has backed up behind the shut gate. */
  tank: number;
  /** 0 to 1: how much of a let-go tank is still on its way out. */
  surge: number;
  /** Swipes that can be taken back. */
  undos: number;
  /** The next toy the toy tool drops. */
  toy: ToyId;
  /** How hard the water is running anywhere, 0 to 1, eased: for the sound. */
  rush: number;
}

/** `x`, `z`: where on the map. */
export type SessionEvent =
  | { readonly kind: "goal"; readonly goal: Goal }
  | { readonly kind: "awake" }
  /** More folk have moved in. `folk`: how many there are now. Comes right after
   * the `goal`, `find` or `granted` that did it. */
  | {
      readonly kind: "grew";
      readonly why: "goal" | "find" | "wish";
      readonly brings: string;
      readonly more: number;
      readonly folk: number;
    }
  /** A milestone: it is a village now. After its `grew`. */
  | { readonly kind: "rank"; readonly rank: Rank; readonly brings: string }
  /** They ask for something new. */
  | { readonly kind: "wish"; readonly wish: Wish }
  | { readonly kind: "granted"; readonly wish: Wish }
  /** Something has gone up, or up again after a flood. */
  | {
      readonly kind: "built";
      readonly thing: ThingId;
      readonly x: number;
      readonly z: number;
      readonly isAgain: boolean;
    }
  | { readonly kind: "find"; readonly find: Find }
  /** A dam gave way. `size` 0 to 1. */
  | {
      readonly kind: "burst";
      readonly x: number;
      readonly z: number;
      readonly size: number;
    }
  /** `size`: 1 from afar, less for a small charge set from close by. */
  | {
      readonly kind: "boom";
      readonly x: number;
      readonly z: number;
      readonly size: number;
    }
  | { readonly kind: "steam"; readonly x: number; readonly z: number }
  /** Something was lifted off its place, or fell in. */
  | {
      readonly kind: "afloat" | "splash" | "over-the-edge";
      readonly thing: ThingId;
      readonly x: number;
      readonly z: number;
    }
  | {
      readonly kind: "dug" | "piled";
      readonly x: number;
      readonly z: number;
      readonly size: number;
    }
  | { readonly kind: "no-earth" }
  /** The player has put the bridge somewhere. */
  | { readonly kind: "bridge-put"; readonly x: number; readonly z: number }
  /** A swipe met rock that only a blast breaks. Not told more than now and then. */
  | { readonly kind: "too-hard"; readonly x: number; readonly z: number }
  | { readonly kind: "tank-full" }
  /** FLOOD pulled with something in the tank; `size` 0 to 1. */
  | { readonly kind: "surge"; readonly size: number }
  | { readonly kind: "undone" }
  /** Water got into a home: where, and how many are wet now. */
  | {
      readonly kind: "home-wet";
      readonly x: number;
      readonly z: number;
      readonly n: number;
    }
  /** A flood has gone by. */
  | { readonly kind: "seen"; readonly drops: YearDrops }
  /** As it was before the lever. */
  | { readonly kind: "rewound" }
  | { readonly kind: "offer"; readonly offers: readonly Offer[] }
  /** The next year begins: who came, and where. */
  | { readonly kind: "year"; readonly year: number }
  | {
      readonly kind: "years-over";
      readonly folk: number;
      readonly drops: number;
    }
  | {
      readonly kind: "dare-won";
      readonly swipes: number;
      readonly drops: Drops;
    }
  | { readonly kind: "dare-lost"; readonly why: string }
  | { readonly kind: "wave"; readonly size: number }
  | { readonly kind: "flood"; readonly n: number };
