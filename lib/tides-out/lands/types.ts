import type {
  Drive,
  DriveEvent,
  DriveInput,
  Pad,
  Spout,
  Stats,
} from "../drive";
import type { Tramp } from "../drive";
import type { SeaId } from "../ids";
import type { Dice } from "../math";
import type { Ramp, Solid } from "../shapes";
import type { ToySet } from "../toybox";
import type { SetPlan } from "../toysets";
import type { World } from "../world";
import type { WonkId } from "../wonk";

/**
 * Lands beyond the sea bed: through a door that stands in the sand. Each has
 * a small place of its own to drive about in, and six joke levels of about
 * twenty seconds with a flag at the end. Three flags and the next land opens;
 * every one can be gone back to for ever. Append only: a save holds these ids.
 *
 * To make one: a file here with its `Land` (places laid out by `makePlace` in
 * place.ts, levels that move their things in `step`), and one in
 * components/tides-out/engine/lands with its `LandLook` (sky, ground, and a
 * model for every id its things have). Then a line in each index.
 */
export const LAND_IDS = ["moon", "kitchen"] as const;
export type LandId = (typeof LAND_IDS)[number];
export const LEVEL_NUMBERS = [1, 2, 3, 4, 5, 6] as const;
export type LevelNumber = (typeof LEVEL_NUMBERS)[number];
export type LevelId = `${LandId}-${LevelNumber}`;
export const LEVEL_IDS: readonly LevelId[] = LAND_IDS.flatMap((land) =>
  LEVEL_NUMBERS.map((n) => `${land}-${n}` as LevelId)
);
export const landOf = (id: LevelId) => id.slice(0, -2) as LandId;
export const numberOf = (id: LevelId) => Number(id.slice(-1)) as LevelNumber;

/** Flags in a land before the next one opens. */
export const FLAGS_TO_OPEN = 3;

/** Something with a picture: `id` is a model in the land's look, a toy
 *  ("gnome", "cow", any `ToyId`), or one everybody has ("ufo"). */
export interface Thing {
  id: string;
  x: number;
  /** Its foot. */
  y: number;
  z: number;
  /** Radians: which way it faces, nose up, over to the side. */
  yaw?: number;
  pitch?: number;
  roll?: number;
  /** Turned any way at all, instead of those three. */
  q?: readonly [number, number, number, number];
  size?: number;
  /** Squashed: times `size`, up and sideways. */
  up?: number;
  wide?: number;
  /** Solid this far round, and this high (12); left out: driven through. */
  r?: number;
  h?: number;
  isHidden?: boolean;
  /** Whatever the level wants to remember about it. */
  n?: number;
  v?: number;
}

/** A floor to drive on with nothing round it: a rock, a shelf, a plate. */
export interface Deck {
  x: number;
  z: number;
  yaw?: number;
  long: number;
  wide: number;
  /** Its top, in the middle; and how much higher its far end is (`yaw`). */
  y: number;
  rise?: number;
  /** `long` across, and no `wide`. */
  isRound?: boolean;
  /** For the look, if it has more than one sort. */
  kind?: string;
}

export interface Flag {
  x: number;
  z: number;
  /** Over the ground there. */
  up?: number;
  /** It may walk off, fly or hide: where it is at `t` seconds. */
  at?(
    t: number,
    d: { x: number; z: number }
  ): { x: number; y?: number; z: number };
}

export interface LandDoor {
  /** null: home, to the sea bed. */
  to: "home" | "next";
  x: number;
  z: number;
  /** The way she drives in at it. */
  yaw: number;
}
export interface LevelArch {
  n: LevelNumber;
  x: number;
  z: number;
  yaw: number;
}

export interface LandWorld extends World {
  flag: Flag | null;
  /** One little golden gnome, hidden: never in the same place twice. */
  gnome: { x: number; y?: number; z: number } | null;
  /** Lower than this is off it. */
  floor: number;
  /** Whether the ground is a grid (`land`) to be drawn. */
  hasLand: boolean;
  decks: readonly Deck[];
  /** What stands still. */
  things: readonly Thing[];
  /** What a level's `step` may move, hide, or add to. */
  movers: Thing[];
  sets: readonly ToySet[];
  arches: readonly LevelArch[];
  doors: readonly LandDoor[];
  /** Where the giant golden gnome goes, once all six are won. */
  plinth: { x: number; z: number } | null;
}

/** What `makePlace` wants to know: leave out whatever there is none of. */
export interface Plan {
  start: { x: number; z: number; yaw: number };
  /** The ground, a grid from -half to half; or none, only decks. */
  shape?(x: number, z: number): number;
  half?: number;
  cell?: number;
  /** A flat floor that nobody draws, this high: the level draws its own. */
  flat?: number;
  decks?: readonly Deck[];
  /** She is kept within this of the middle; left out: she can fall off. */
  edge?: number;
  floor?: number;
  ice?(x: number, z: number): number;
  ramps?: readonly Ramp[];
  solids?: readonly Solid[];
  pads?: readonly Pad[];
  spouts?: readonly Spout[];
  tramps?: readonly Tramp[];
  /** `y` is filled in from the ground when it is left out. */
  things?: readonly Put[];
  movers?: readonly Put[];
  sets?: readonly { set: SetPlan; x: number; z: number; yaw?: number }[];
  flag?: Flag;
  gnome?: { x: number; y?: number; z: number };
  arches?: readonly LevelArch[];
  doors?: readonly LandDoor[];
  plinth?: { x: number; z: number };
  /** Whose tune the band plays. */
  tune?: SeaId;
}
export type Put = Omit<Thing, "y"> & { y?: number };

/** What a level or a land does by itself: the bits it may read and move. */
export interface LandRun {
  q: LandPlay;
  world: LandWorld;
  d: Drive;
  input: DriveInput;
  /** She honked, this very step. */
  isHonk: boolean;
  driven: readonly DriveEvent[];
  roll: Dice;
  /** Said and shown; a plain constant, recorded ahead. Once each, unless
   *  `isAgain`. */
  say(text: string, isAgain?: boolean): void;
  /** Big letters, for a moment. */
  yell(text: string, more?: string): void;
  /** One of the game's sounds (`SoundId`), by name. */
  noise(what: string, n?: number): void;
  puff(kind: PuffKind, x: number, y: number, z: number, n?: number): void;
  /** She has it. */
  win(): void;
  /** Put down somewhere else, on her wheels. */
  put(x: number, y: number, z: number, yaw: number): void;
}
export type PuffKind = "dust" | "party" | "star" | "crumb" | "splash" | "zed";

export interface Level {
  id: LevelId;
  /** A pun, on the card: "Car-ton of eggs". */
  name: string;
  /** Said and shown as it starts; and one of these when she wins. */
  line: string;
  won: readonly string[];
  /** What she is, all the way through; null: her own car. */
  wonk: WonkId | null;
  /** Seconds for the golden gnome's respect: "Quick!" */
  quick: number;
  /** If not the land's own. */
  weight?: number;
  /** Laid out from a seed. Falling off it puts her back where she was last
   *  on her feet, at once. */
  world(seed: number): LandWorld;
  /** Sixty times a second, before the flag is looked at. */
  step?(r: LandRun): void;
  /** She fell off: put her somewhere (`r.put`) and return true, or leave it. */
  fell?(r: LandRun): boolean;
  /** Said when she falls off, one of them; there is always one. */
  oops?: readonly string[];
  /** Every other sentence `step` may say, for the recording. */
  says?: readonly string[];
  /** Where a bot would drive to: the flag, if left out. */
  bot?(r: { q: LandPlay; d: Drive; world: LandWorld }): {
    x: number;
    z: number;
    isHonk?: boolean;
    isTurbo?: boolean;
    /** This share of the gas. */
    gas?: number;
  };
}

export interface Land {
  id: LandId;
  name: string;
  /** Said the first time she drives in. */
  line: string;
  /** Times as heavy: the Moon is light. */
  weight: number;
  world(seed: number): LandWorld;
  levels: readonly Level[];
  /** Its own goings-on while she drives about. */
  step?(r: LandRun): void;
  says?: readonly string[];
}

/** All that goes on in a land, or in one of its levels. */
export interface LandPlay {
  id: LandId;
  land: Land;
  level: Level | null;
  weight: number;
  /** Seconds since she first moved; and since she won, or -1. */
  t: number;
  wonT: number;
  hasMoved: boolean;
  /** Where the flag is now; null where there is none. */
  flag: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    size: number;
    /** Only a flag that is on can be driven into. */
    isOn: boolean;
    isShown: boolean;
    q?: readonly [number, number, number, number];
  } | null;
  gnome: { x: number; y: number; z: number; isGot: boolean } | null;
  /** Where she last stood, and before that. */
  safe: { x: number; y: number; z: number; yaw: number };
  next: { x: number; y: number; z: number; yaw: number };
  safeT: number;
  falls: number;
  /** Things the garage doesn't know about: she got fatter. */
  stats: Partial<Stats>;
  /** The arch or door last driven through: not again until she has left. */
  at: string | null;
  said: string[];
  /** Whatever the level wants to remember, and the picture to know. */
  n: Record<string, number>;
}

export type LandEvent =
  | { kind: "level"; id: LevelId }
  | { kind: "door"; to: LandDoor["to"] }
  | { kind: "won"; id: LevelId; time: number; isQuick: boolean; line: string }
  | { kind: "goldgnome"; id: LevelId; x: number; y: number; z: number }
  | { kind: "fell"; n: number; line: string }
  | { kind: "tell"; text: string }
  | { kind: "yell"; text: string; more: string }
  | { kind: "noise"; what: string; n?: number }
  | {
      kind: "puff";
      what: PuffKind;
      x: number;
      y: number;
      z: number;
      n: number;
    };
