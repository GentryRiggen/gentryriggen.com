/**
 * Tattletale's engine: a house cut open at the side, somebody hiding in it as
 * a lamp, and Gran. Everywhere is a floor and an x. No three.js, no React.
 */

import type { Quiet, QuietId, Touch } from "./quiet";
import type { Rng } from "./rng";
import type { Sea } from "./swell";

export type KindId =
  | "chair"
  | "lamp"
  | "teapot"
  | "umbrellas"
  | "plant"
  | "teddy"
  | "stool"
  | "bin"
  | "clock"
  | "books"
  | "duck"
  | "cushion"
  | "vase"
  | "boots"
  | "pumpkin"
  | "cello"
  | "hatstand"
  | "globe"
  | "can"
  | "dummy"
  | "horse"
  | "gramophone"
  | "wool"
  | "broom"
  // Aboard.
  | "lifebelt"
  | "lantern"
  | "rope"
  | "deckchair"
  | "hat"
  | "pelican"
  | "spyglass"
  | "accordion";

/** One of those, or nobody but yourself. */
export type Own = KindId | "me";

/** What Gran does with one. */
export type UseId =
  | "sit"
  | "switch"
  | "pour"
  | "drop"
  | "water"
  | "hug"
  | "bin"
  | "wind"
  | "read"
  | "squeak"
  | "plump"
  | "dust"
  | "shake"
  | "knock"
  | "play"
  | "hang"
  | "spin"
  | "dress"
  | "rock"
  | "sweep"
  | "roll"
  | "coil"
  | "try"
  | "feed"
  | "peer"
  | "squeeze";

export type RoomId = string;
export type SpotId = string;
export type DoorId = string;
export type LinkId = string;

export interface Place {
  f: number;
  x: number;
}

export interface Room {
  id: RoomId;
  f: number;
  x0: number;
  x1: number;
}

export type LinkKind = "stairs" | "steps" | "slide" | "secret";

/** A way from one floor to another. */
export interface Link {
  id: LinkId;
  kind: LinkKind;
  a: Place;
  b: Place;
  /** Seconds on tiptoe. */
  secs: number;
  /** Only from a to b. */
  isOneWay?: boolean;
  /** It says so, however softly you go. */
  isLoud?: boolean;
}

export interface Door {
  id: DoorId;
  f: number;
  x: number;
}

export type SpotKind =
  | "curtain"
  | "table"
  | "sofa"
  | "coats"
  | "understairs"
  | "bath"
  | "screen"
  | "sacks"
  | "armchair"
  | "den"
  | "theatre"
  // Aboard.
  | "bunk"
  | "counter"
  | "sail"
  | "flags";

/**
 * With ten things to be, or with none: only real places to hide, as nobody but
 * yourself. The same house, the same nights and the same Gran.
 */
export type Sort = "things" | "hiding";

/** Something to be tucked behind, or under. */
export interface Spot {
  id: SpotId;
  kind: SpotKind;
  f: number;
  x: number;
  half: number;
  /** What goes there is at most, or at least, this tall. */
  most?: number;
  least?: number;
  /** You are under it, and not behind it. */
  isLow?: boolean;
  /** It hides all of a thing but what sticks out at its edge. */
  isSide?: boolean;
}

/** A place to put a thing. */
export interface Seat extends Place {
  /** Up on a table, or in a bed. */
  isUp: boolean;
  /** Tucked behind, or under, this. */
  spot: SpotId | null;
  /** How much further back than things there mostly stand; less is nearer. */
  back?: number;
  /** Turned so far to its left, in radians. */
  turn?: number;
  /**
   * How much of that was done by hand, from in the room: 0 to 1. At 0 only
   * the place counts, as it does from outside.
   */
  fit?: number;
}

/** Something flat that small things stand on. */
export interface Surface {
  f: number;
  x0: number;
  x1: number;
  y: number;
  isBed?: boolean;
}

export interface Spill {
  id: string;
  kind: "mud" | "flour" | "water";
  f: number;
  x: number;
}

export interface Anchor {
  f: number;
  x: number;
  /** Only small things fit: it is on a table. */
  isTop?: boolean;
}

export type HouseId = "gran" | "boat";

/** A whole house, as data. */
export interface House {
  id: HouseId;
  rooms: readonly Room[];
  links: readonly Link[];
  doors: readonly Door[];
  spots: readonly Spot[];
  surfaces: readonly Surface[];
  spills: readonly Spill[];
  anchors: readonly Anchor[];
  /** Where each room's lamp hangs: right under it, everything shows. */
  lamps: readonly Place[];
  /** What she owns, by kind. */
  owns: Readonly<Partial<Record<KindId, number>>>;
  /** Home, and what it is. She counts here. */
  home: "clock" | "bell";
  clock: Place;
  /** Where you start. */
  start: Place;
  /** Where the squeaky toy, the ball and the dog's basket may be. */
  toys: readonly Place[];
  basket: Place;
  /** It rolls in the swell, and loose things slide. */
  hasSwell?: boolean;
  nights: readonly Night[];
}

export interface Thing extends Seat {
  key: number;
  kind: KindId;
  isLit: boolean;
  /** You have moved it. */
  isTouched: boolean;
}

/** Somewhere, or part of the way along a link (0 at a, 1 at b). */
export interface Body extends Place {
  link: LinkId | null;
  t: number;
  face: 1 | -1;
}

export type Leg = { walk: number } | { link: LinkId; isUp: boolean };

export type Gait = "still" | "tiptoe" | "run" | "shuffle" | "carry";

export type Errand =
  | { do: "stand" }
  /** Be this, there. */
  | { do: "be"; kind: KindId; seat: Seat }
  /** Get behind it, or under it, as yourself. */
  | { do: "hide"; spot: SpotId }
  | { do: "lift"; key: number }
  | { do: "put"; seat: Seat }
  | { do: "squeak" }
  | { do: "home" };

export interface Kid {
  at: Body;
  gait: Gait;
  as: KindId | null;
  /**
   * As a thing: up on something, or tucked behind something. With nothing in
   * `as`, it is you yourself behind the curtain.
   */
  isUp: boolean;
  spot: SpotId | null;
  /** As a thing, put just so from in the room (see `Seat`). */
  back: number;
  turn: number;
  fit: number;
  /** Where your finger wants you, in there. */
  aim: { x: number; back: number; turn: number } | null;
  /** How high up the last tap was: on the table, or under it. */
  reach: number;
  legs: Leg[];
  isRunning: boolean;
  errand: Errand;
  stick: { x: number; y: number; isRun: boolean } | null;
  /** As a thing, one push: which way, for how long, and what it is up against. */
  push: {
    way: 1 | -1;
    secs: number;
    /** Seconds against something; then it goes on past it. */
    held: number;
    isLetGo: boolean;
  } | null;
  /** 0 to 1: at 1 it gets out. */
  giggle: number;
  /** The small game of keeping it in, while one is on. */
  quiet: Quiet | null;
  lastQuiet: QuietId | null;
  /** What your finger does in it. */
  touch: Touch;
  /** Titters that got out since she came near. */
  slips: number;
  /** Seconds before it can start again. */
  calm: number;
  /** Seconds since she was last near. */
  alone: number;
  /** Deals the games. Gran's dice are her own, and never know of it. */
  luck: Rng;
  /** What is still on your feet, in steps. */
  wet: number;
  wetWith: Spill["kind"];
  /** Seconds left of turning into, or out of, something. */
  fold: number;
  /** What you have in your arms: a thing by its key, or the ball. */
  carrying: number | null;
  /** Moved in this step. */
  isMoving: boolean;
  /** Since the last footfall, in units. */
  stride: number;
  /** Which walk the prints belong to. */
  trail: number;
}

/** What a clue is about. New kinds are new rows in gran/clues.ts. */
export type ClueKind =
  | "wrong"
  | "place"
  | "many"
  | "moved"
  | "again"
  | "hunch"
  | "door"
  | "prints"
  | "dog"
  | "noise"
  | "stir"
  | "giggle"
  | "lost"
  | "feet";

/**
 * What is odd about where a thing stands: the floor, for a teapot; in the way
 * of a door or the stairs; all alone in the middle of a floor.
 */
export type Odd = "floor" | "way" | "alone";

/** What speaks for a place, or against it, and what it was beside. */
export interface Why {
  is:
    | "kin"
    | "friends"
    | "color"
    | "size"
    | "company"
    | "crowd"
    | "table"
    | "by"
    | "wall"
    | "cover"
    | "dim"
    // Against it.
    | "wrong"
    | "way"
    | "floor"
    | "alone"
    | "gap"
    | "edge"
    | "squash"
    | "lamp"
    | "first";
  by?: KindId | SpotKind;
}

/** What can be said of your place afterwards. She never hears of it. */
export interface Looks {
  good: Why | null;
  bad: Why | null;
}

/** A thing by its key, or a hiding place by its id. */
export type Target = number | SpotId;

export interface Clue {
  id: number;
  kind: ClueKind;
  at: Place;
  room: RoomId;
  /** What it points at, and how much (0 to 1). */
  targets: readonly { target: Target; weight: number }[];
  strength: number;
  born: number;
  thing?: KindId;
  /** How many she sees, for counting. */
  count?: number;
  odd?: Odd;
  spill?: Spill["kind"];
}

export type Trust = Record<ClueKind, number>;

/** What she keeps from one round to the next. */
export interface Memory {
  trust: Trust;
  /** How often lately you were one of these, or hid there. */
  been: Partial<Record<KindId, number>>;
  /** And where: by nook (`nookOf`). */
  hid: Record<string, number>;
  knowsSecret: boolean;
  /** What you had in your pocket last time. */
  pocket: readonly KindId[];
}

export interface Known extends Seat {
  key: number;
  kind: KindId;
  isLit: boolean;
}

/**
 * Something that wasn't there before, and stands well enough that she doesn't
 * go straight for it. It may look right at once, or want a second look.
 */
export interface Wonder {
  key: number;
  isTwice: boolean;
}

export interface Mind {
  memory: Memory;
  /** Where everything stands, as far as she knows. */
  known: Known[];
  /** Where everything stood before the round. */
  marks: readonly Known[];
  /** What she has counted tonight: one more in a room, and she knows. */
  counted: readonly KindId[];
  clues: Clue[];
  /** When she last looked round a room, in seconds; -99 for not yet. */
  looked: Record<RoomId, number>;
  /** When she last poked something, and found it was only that. */
  cleared: { target: Target; at: number }[];
  /** Doors she has seen open, and shut. */
  doorsSeen: DoorId[];
  printsSeen: number[];
  /** What was not where it should be when she last looked round. */
  odd: number[];
  /** What caught her eye in here, and is still to be looked at. */
  wonders: Wonder[];
  /** How sharply she is looking this time: about 1. */
  care: number;
  /** Fooled just now, she doubts what she sees until then (seconds). */
  doubt: number;
  nextClue: number;
}

export type Doing =
  | { do: "count" }
  | { do: "think"; left: number; then: Intent }
  | { do: "go"; legs: Leg[]; intent: Intent }
  | { do: "look"; left: number; total: number }
  | { do: "stare"; left: number; key: number }
  /** She looks right at something; twice, if it isn't quite right. */
  | { do: "eye"; left: number; total: number; key: number; isTwice: boolean }
  | { do: "lean"; left: number; target: Target; clue: Clue | null }
  | {
      do: "poke";
      left: number;
      target: Target;
      clue: Clue | null;
      isHit: boolean;
    }
  | { do: "oops"; left: number; target: Target }
  | { do: "check"; left: number; spot: SpotId }
  | { do: "use"; left: number; total: number; key: number; use: UseId }
  | { do: "gasp"; left: number }
  /** She has touched you: eyes shut, and you get a start. */
  | { do: "tag"; left: number }
  | {
      do: "chase";
      legs: Leg[];
      to: Place;
      /** She saw you get in there. */
      into?: SpotId;
    }
  | { do: "huff"; left: number }
  | { do: "bluff"; legs: Leg[]; left: number; room: RoomId; then: Intent }
  | { do: "done" };

export type Intent =
  | { go: "room"; room: RoomId; at: Place; clue: Clue | null }
  | { go: "target"; target: Target; at: Place; clue: Clue | null }
  | { go: "spot"; spot: SpotId; at: Place }
  | { go: "use"; key: number; at: Place }
  | { go: "eye"; key: number; at: Place; isTwice: boolean };

export interface Gran {
  at: Body;
  doing: Doing;
  mind: Mind;
  /** What is in her bubble. */
  bubble: Bubble | null;
  isHumming: boolean;
  /** What she has done in this room since she came in. */
  hasChecked: boolean;
  hasUsed: boolean;
  /** She has had her hunch about this room, or had none. */
  hasPoked: boolean;
  /** Until then she knows that you are somewhere near (seconds). */
  keen: number;
  /** When she last used something, in seconds. */
  lastUse: number;
  stride: number;
}

export interface Bubble {
  clue: ClueKind | "look" | "use" | "aha" | "oops" | "huh" | "doubt" | "sea";
  thing?: KindId;
  spot?: SpotKind;
  count?: number;
  spill?: Spill["kind"];
  /** Which way it sends her. */
  way?: -1 | 0 | 1;
  until: number;
}

export interface Dog {
  at: Body;
  legs: Leg[];
  isWagging: boolean;
  /** Lying by the ball. */
  hasBall: boolean;
  wait: number;
}

export interface Print {
  id: number;
  f: number;
  x: number;
  face: 1 | -1;
  kind: Spill["kind"];
  /** The same walk. */
  trail: number;
}

export interface DoorState {
  id: DoorId;
  isOpen: boolean;
  /** Swinging for somebody going through: seconds left. */
  swing: number;
  /** Who left it. */
  by: "kid" | "gran" | null;
}

export type Command =
  | {
      do: "go";
      f: number;
      x: number;
      /** How high up it was tapped. */
      y?: number;
      isRun: boolean;
      link?: LinkId;
    }
  /** Be something from your pocket: here, or over there, `y` off the floor. */
  | {
      do: "be";
      kind: KindId;
      at?: { f: number; x: number; y: number };
      isRun?: boolean;
    }
  /** As yourself, behind or under that. */
  | { do: "hide"; spot: SpotId; isRun?: boolean }
  | { do: "lift"; key: number; isRun: boolean }
  /** Put down what you carry: there, or here where you are. */
  | { do: "put"; f: number; x: number; y: number }
  | { do: "drop" }
  | { do: "self" }
  /** Away: the game was paused under that finger. */
  | { do: "hold"; isOn: boolean; isAway?: boolean }
  /** Slide, in the games that want it: -1 to 1. */
  | { do: "lean"; to: number }
  /** That titter, before it pops. */
  | { do: "catch"; i: number }
  | { do: "stick"; x: number; y: number; isRun: boolean }
  /** As a thing, from in the room: along to there, that far back, turned so. */
  | { do: "fit"; x: number; back: number; turn: number }
  | { do: "squeak"; isRun: boolean }
  /** Count faster, or as she was. Nothing but you ever asks for it. */
  | { do: "hurry"; isOn: boolean }
  | { do: "home"; isRun: boolean };

export type Ending = "caught" | "kettle" | "home";

export type RoundEvent =
  | { is: "hurry" }
  | { is: "hunt" }
  | { is: "fold"; kind: KindId | null; at: Seat }
  /** Behind something, as yourself. */
  | { is: "hid"; at: Seat }
  | { is: "step"; who: "kid" | "gran"; gait: Gait; at: Place }
  | {
      is: "door";
      id: DoorId;
      isOpen: boolean;
      who: "kid" | "gran";
      isLoud: boolean;
    }
  | { is: "splat"; spill: Spill["kind"]; at: Place }
  | { is: "creak"; at: Place }
  | { is: "slide"; at: Place }
  | { is: "secret"; at: Place; who: "kid" | "gran" }
  | { is: "squeak"; at: Place }
  | { is: "unplug"; key: number }
  /** Time to keep quiet; kept; and a small one that got out. */
  | { is: "hush"; id: QuietId; at: Place }
  | { is: "phew"; id: QuietId; at: Place }
  | { is: "titter"; id: QuietId; at: Place }
  | { is: "lift"; key: number; at: Place }
  | { is: "put"; key: number; at: Place }
  | { is: "clue"; clue: Clue }
  | { is: "off"; intent: Intent }
  | { is: "poke"; target: Target; at: Place }
  | {
      is: "oops";
      target: Target;
      at: Place;
      clue: ClueKind | null;
      isLie: boolean;
    }
  | { is: "doubt"; target: Target; at: Place }
  | { is: "check"; spot: SpotId; at: Place }
  | { is: "use"; key: number; use: UseId; isKid: boolean; at: Place }
  | { is: "used"; key: number; isKid: boolean; at: Place }
  | { is: "stare"; key: number; at: Place }
  | { is: "giggle"; at: Place }
  | { is: "gasp"; at: Place; how: Found; looks?: Looks }
  | { is: "tag"; at: Place }
  /** She stops to look at something: you, or not. And turns back to it. */
  | { is: "eye"; key: number; at: Place }
  | { is: "twice"; key: number; at: Place }
  /** She looked right at you, and saw a thing. */
  | { is: "pass"; at: Place; isTwice?: boolean; looks?: Looks }
  | { is: "dart"; at: Place }
  | { is: "lost"; at: Place }
  | { is: "sawSecret"; at: Place }
  | { is: "wag"; at: Place }
  | { is: "chime"; at: Place }
  | { is: "bluff"; at: Place }
  /** A long roll: it leans that way, and then loose things slide. */
  | { is: "heel"; way: 1 | -1; at: Place }
  | { is: "slid"; way: 1 | -1 }
  /** She saw something move with the sea, and puts it down to that. */
  | { is: "sea"; at: Place; isKid: boolean }
  /** She came down the slide. */
  | { is: "whee"; at: Place }
  | { is: "close"; at: Place }
  | { is: "call"; at: Place }
  | { is: "peep"; at: Place }
  | { is: "over"; how: Ending };

/** How she found you: the clue that sent her, or what she saw. */
export type Found = ClueKind | "saw" | "spot";

/** An event, when it was, and what was so at the time. */
export interface Logged {
  t: number;
  event: RoundEvent;
  /** For a clue: you made it, and it isn't you. */
  isLie?: boolean;
  /** For a clue: it points at you. */
  isTrue?: boolean;
}

export interface Night {
  n: number;
  /** Seconds. */
  count: number;
  hunt: number;
  /** When she calls "Yoo-hoo!", and you can't help it. */
  calls: readonly number[];
  /** When the clock lights up and you may run home unseen. */
  chime: number;
  walk: number;
  chase: number;
  gasp: number;
  /** How far a thing may stand from its place before she is sure of it. */
  sharp: number;
  /** Seconds of looking round a room. */
  look: number;
  /** Standing out this much, a thing is what she goes for (`stands`, eye.ts). */
  eye: number;
  /** And this much, she looks at it twice. */
  twice: number;
  /** How often she pokes at something in a room for no reason at all. */
  hunch: number;
  /** How well she knows her own things when she sees them. */
  recall: number;
  /** The last time she finds you: you are caught. */
  finds: number;
  /** How many kinds she has counted. */
  counts: number;
  /** How often she looks behind a curtain she comes by. */
  habit: number;
  /** How much sooner she looks behind a near one: at 0 the far corner is as likely. */
  near: number;
  /** How fast a giggle grows. */
  tickle: number;
  /** How hard it is to keep a giggle in, 0 to 1, and how many slips are only a titter. */
  hush: number;
  slips: number;
  clues: readonly ClueKind[];
  hasSpills: boolean;
  hasDog: boolean;
  isBluffer: boolean;
  /** Seconds between long rolls, and how far loose things slide in one. */
  sea?: { every: number; slide: number };
  /** In a roll curtains swing out, and she sees whose feet are under them. */
  hasFeet?: boolean;
  /** She comes down the slide after you. */
  isSlider?: boolean;
}

export interface Round {
  sort: Sort;
  house: House;
  night: Night;
  sea: Sea | null;
  seed: number;
  rng: { s: number };
  /** Steps since she began to count. */
  tick: number;
  /** Seconds left of counting. */
  toCount: number;
  /** You have asked her to count faster. */
  isHurried: boolean;
  /** Seconds into the hunt. */
  hunted: number;
  calls: number;
  phase: "count" | "hunt" | "over";
  things: Thing[];
  /** What you can be, and what she has already found you as. */
  pocket: { kind: KindId; isUsed: boolean }[];
  /** How often she has found you: the third time is the last. */
  finds: number;
  doors: DoorState[];
  prints: Print[];
  spills: Spill[];
  toy: Place;
  ball: Place | null;
  kid: Kid;
  gran: Gran;
  dog: Dog | null;
  isClockLit: boolean;
  /** You have hidden since she came looking: nobody is home who never hid. */
  hasHid: boolean;
  /** Seconds into the hunt when she last found you, or null. */
  foundAt: number | null;
  ending: Ending | null;
  wasFound: boolean;
  foundBy: Found | null;
  fooledHer: boolean;
  /** How near she came while you hid, and when. */
  nearest: { gap: number; t: number; at: Place };
  events: RoundEvent[];
  log: Logged[];
}
