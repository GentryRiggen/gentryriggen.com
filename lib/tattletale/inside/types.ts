import type { Rng } from "../rng";

/**
 * Tattletale from the inside: a round of hide and seek in real rooms. Metres,
 * y up, the floor at 0. All of it is plain JSON, and it only ever changes in
 * `step`, so it can be played here, tested, or sent to another iPad.
 */

export type PlayerId = 0 | 1 | 2 | 3;
/** A sort of thing, by the name it has in its place: see places/types.ts. */
export type KindId = string;

/** Something solid: nothing goes through it, and nobody sees through it. */
export interface Box {
  id: string;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
  /** A wall: taken away when it is between you and the camera. */
  isWall?: boolean;
  /** Part of the outer wall on that side, and taken away with it. */
  side?: "far" | "near" | "west" | "east";
  /** What it is, for a plain drawing of it: see components/.../rooms. */
  look?: string;
}

/** Where things of that sort are kept. */
export type Ground = "floor" | "shelf" | "table" | "seat";

/** A level place to stand on. */
export interface Surface {
  id: string;
  ground: Ground;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
  /** Which way things on it face, if they all do (0 is +z, a quarter is +x). */
  face?: number;
}

/** Where something stands, and how it is turned. */
export interface Pose {
  x: number;
  y: number;
  z: number;
  /** Radians: 0 faces +z. */
  turn: number;
  /** The surface it stands on. */
  on: string;
}

export interface Lamp {
  x: number;
  y: number;
  z: number;
  color: string;
  /** Candela, as three.js has it. */
  power: number;
  isSpot?: boolean;
}

/** Somewhere a seeker walks to, and the ways worth looking from there. */
export interface Stop {
  id: string;
  x: number;
  z: number;
  looks: readonly number[];
}

/** Where a photograph is taken from. */
export interface Spy {
  id: string;
  x: number;
  y: number;
  z: number;
}

/** A room as the rules know it. What it looks like is `model`'s business. */
export interface Room {
  id: string;
  bounds: Omit<Box, "id" | "isWall" | "look">;
  solids: readonly Box[];
  shelves: readonly Surface[];
  /** What lives here, and where. */
  things: readonly { kind: KindId; pose: Pose }[];
  lights: readonly Lamp[];
  stops: readonly Stop[];
  spies: readonly Spy[];
  /** Where a seeker comes in, and where you begin. */
  door: { x: number; z: number; turn: number };
  start: Pose;
  /** All of it from outside, if it isn't as big as Gran's: what is in the
   * middle, from how far off and which way, and the furthest there is. */
  view?: {
    at: readonly [number, number, number];
    far: number;
    turn: number;
    tilt: number;
    most: number;
  };
  /** Two rooms side by side, with the wall between them at x 0. */
  isSplit?: boolean;
  /** Which drawing of it: see components/tattletale/inside/places. */
  model: string;
}

/** What gave you away most. */
export type Why =
  /** Its colour, or how hard its edge is. */
  | "color"
  /** All of it can be seen. */
  | "showing"
  /** That sort of thing isn't kept there. */
  | "ground"
  /** Nothing like it near. */
  | "alone"
  /** Turned an odd way. */
  | "turned"
  /** Not in line with the others. */
  | "line"
  /** Nearer to one beside it than to the other. */
  | "gap"
  /** Nothing: that was it. */
  | "none";

/** What Gran's photo says. */
export interface Mark {
  /** 0 to 1: how much of you is in the picture at all. */
  seen: number;
  /** 0 to 1: how much that stands out from what is round it. */
  out: number;
  /** 0 to 1: how like one that belongs there you stand. */
  belongs: number;
  /** 0 to 100, all told. */
  total: number;
  name: 1 | 2 | 3 | 4 | 5;
  why: Why;
}

/** Anything that looks like a thing, you included. Nothing says which. */
export interface Thing {
  key: number;
  kind: KindId;
  pose: Pose;
  /** Turning, just now. */
  isStirring: boolean;
  /** How it caught the eye in a photo, 0 to 1. A seeker isn't told. */
  out: number;
  /** Poked, and only what it looks like. */
  isCleared: boolean;
}

export interface Hider {
  role: "hide";
  /** What you are, as the key of a thing. */
  key: number;
  mark: Mark | null;
  isReady: boolean;
  isFound: boolean;
  /** Noises you may still make. */
  noises: number;
  wasNoisy: boolean;
  /** Times somebody looked right at you and never knew. */
  looks: number;
  /** Seconds of it so far, this time. */
  gazed: number;
  /** The nearest anybody came with you in plain sight, and from where. */
  close: { gap: number; eye: Gaze } | null;
  /** A noise with the seeker right there, and you got away with it. */
  cheek: number;
}

export interface Gaze {
  x: number;
  y: number;
  z: number;
  turn: number;
  /** Up, in radians. */
  tilt: number;
}

export interface Seeker {
  role: "seek";
  eye: Gaze;
  /** Wrong pokes left. */
  pokes: number;
  /** Poking that, and for how long so far. */
  poking: { key: number; t: number } | null;
  /** Found so far. */
  found: number;
  /** Everything as it was when they last saw it: all that they may be told. */
  known: Thing[];
  /** The keys of what is in front of their eyes right now. */
  lit: number[];
}

export type Player = Hider | Seeker;
export type Phase = "hide" | "count" | "seek" | "over";

export type Happened =
  | { n: number; t: number; what: "noise"; x: number; z: number }
  | { n: number; t: number; what: "poke"; key: number; by: PlayerId }
  | { n: number; t: number; what: "wrong"; key: number; by: PlayerId }
  | { n: number; t: number; what: "found"; key: number; by: PlayerId }
  /** Found, and still in it: see `Place.caught`. */
  | { n: number; t: number; what: "caught"; key: number; by: PlayerId };

export interface Rules {
  /** Seconds to hide, or null: as long as you like. */
  hide: number | null;
  count: number;
  seek: number;
  pokes: number;
  noises: number;
  /** The photo gives the seeker a first idea; if not, a good one is worth one
   * more noise. */
  hasHunch: boolean;
  /** Whoever hides may turn while they are looked for. */
  canTurn: boolean;
  /** How many things stand where they don't always. */
  extra: number;
  /** Metres a second. */
  walk: number;
  eye: number;
}

export interface State {
  v: 1;
  room: string;
  rules: Rules;
  dice: Rng;
  /** Seconds since it began, and since this part of it began. */
  t: number;
  since: number;
  phase: Phase;
  things: Thing[];
  /** What there is to be tonight. */
  hand: KindId[];
  players: Player[];
  /** A seeker's first idea of where to look, as vague as the photo was good. */
  hunch: { x: number; z: number; far: number } | null;
  /** The last few things that happened. `n` only goes up. */
  happened: Happened[];
  n: number;
  /** What the place's own rule keeps: plain JSON. */
  extra?: unknown;
}

/** What one player does, this step. Leave out what isn't done. */
export interface Input {
  /** Hiding: be one of these. */
  be?: KindId;
  /** Hiding: stand there. It is settled by the rules, so it can't float. */
  stand?: Pose;
  /** Hiding: what the photo said (taken where you are drawn). */
  mark?: Mark;
  /** Hiding: that will do. */
  isReady?: boolean;
  /** While they seek: turn to face that way, slowly. */
  turn?: number;
  /** While they seek: one noise, on purpose. */
  isNoisy?: boolean;
  /** Seeking: forwards and to the right, -1 to 1. Hiding, where a place lets
   * you (`Place.turn`): along x and z. */
  walk?: readonly [number, number];
  /** Seeking: look that way. */
  look?: readonly [turn: number, tilt: number];
  /** Seeking: poke that. */
  poke?: number;
}

/** What a device may be told to draw: see `seenBy`. */
export interface Seen {
  v: 1;
  room: string;
  phase: Phase;
  /** Seconds left of this part, or null. */
  left: number | null;
  me: PlayerId;
  /** In full, only ever your own. */
  player: Player;
  /** For a seeker, as each was when last seen; never seen, it isn't here. */
  things: Thing[];
  /** What a seeker sees right now (the rest is dark), or null: everything. */
  lit: number[] | null;
  /** Everybody's keys: for those who hide, or when it is over. */
  hiders: { id: PlayerId; key: number; isFound: boolean }[];
  seekers: { id: PlayerId; eye: Gaze; pokes: number; poking: number | null }[];
  hand: KindId[];
  hunch: State["hunch"];
  happened: Happened[];
  /** What a place's own rule lets this player know: see `Place.tell`. */
  extra?: unknown;
}
