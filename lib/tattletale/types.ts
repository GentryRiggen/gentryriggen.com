/**
 * Tattletale's engine: a house cut open at the side, somebody hiding in it as
 * a lamp, and Gran. Everywhere is a floor and an x. No three.js, no React.
 */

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
  | "broom";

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
  | "sweep";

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
  "curtain" | "bed" | "sofa" | "coats" | "understairs" | "bath" | "screen";

/** A plain hiding place. */
export interface Spot {
  id: SpotId;
  kind: SpotKind;
  f: number;
  x: number;
}

/** Something flat that small things stand on. */
export interface Surface {
  f: number;
  x0: number;
  x1: number;
  y: number;
}

export interface Spill {
  id: string;
  kind: "mud" | "flour";
  f: number;
  x: number;
}

export interface Anchor {
  f: number;
  x: number;
  /** Only small things fit: it is on a table. */
  isTop?: boolean;
}

/** A whole house, as data. */
export interface House {
  id: string;
  rooms: readonly Room[];
  links: readonly Link[];
  doors: readonly Door[];
  spots: readonly Spot[];
  surfaces: readonly Surface[];
  spills: readonly Spill[];
  anchors: readonly Anchor[];
  /** What she owns, by kind. */
  owns: Readonly<Partial<Record<KindId, number>>>;
  /** Home. She counts here. */
  clock: Place;
  /** Where you start. */
  start: Place;
  /** Where the squeaky toy, the ball and the dog's basket may be. */
  toys: readonly Place[];
  basket: Place;
}

export interface Thing {
  key: number;
  kind: KindId;
  f: number;
  x: number;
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
  | { do: "become"; key: number }
  /** Be this, where it stood before you took it away. */
  | { do: "fill"; key: number }
  | { do: "hide"; spot: SpotId }
  | { do: "lift"; key: number }
  | { do: "put"; f: number; x: number }
  | { do: "squeak" }
  | { do: "home" };

export interface Kid {
  at: Body;
  gait: Gait;
  as: KindId | null;
  /** Which thing was copied. */
  copied: number | null;
  spot: SpotId | null;
  legs: Leg[];
  isRunning: boolean;
  errand: Errand;
  stick: { x: number; y: number; isRun: boolean } | null;
  /** 0 to 1: at 1 it gets out. */
  giggle: number;
  /** 1 to 0 while it is held in. */
  breath: number;
  isHolding: boolean;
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
  | "many"
  | "moved"
  | "again"
  | "door"
  | "prints"
  | "dark"
  | "dog"
  | "noise"
  | "stir"
  | "giggle"
  | "lost";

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
  spill?: Spill["kind"];
}

export type Trust = Record<ClueKind, number>;

/** What she keeps from one round to the next. */
export interface Memory {
  trust: Trust;
  /** How often lately you were one of these, or hid there. */
  been: Partial<Record<KindId, number>>;
  hid: Record<SpotId, number>;
  knowsSecret: boolean;
}

export interface Known {
  key: number;
  kind: KindId;
  f: number;
  x: number;
  isLit: boolean;
}

export interface Mind {
  memory: Memory;
  /** Where everything stands, as far as she knows. */
  known: Known[];
  /** Where everything stood before the round. */
  marks: readonly Known[];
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
  | { do: "chase"; legs: Leg[]; to: Place }
  | { do: "huff"; left: number }
  | { do: "bluff"; legs: Leg[]; left: number; room: RoomId; then: Intent }
  | { do: "done" };

export type Intent =
  | { go: "room"; room: RoomId; at: Place; clue: Clue | null }
  | { go: "target"; target: Target; at: Place; clue: Clue | null }
  | { go: "spot"; spot: SpotId; at: Place }
  | { go: "use"; key: number; at: Place };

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
  /** When she last used something, in seconds. */
  lastUse: number;
  stride: number;
}

export interface Bubble {
  clue: ClueKind | "look" | "use" | "aha" | "oops" | "huh" | "doubt";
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
  | { do: "go"; f: number; x: number; isRun: boolean; link?: LinkId }
  | { do: "become"; key: number; isRun: boolean }
  | { do: "hide"; spot: SpotId; isRun: boolean }
  | { do: "fill"; key: number; isRun: boolean }
  | { do: "lift"; key: number; isRun: boolean }
  /** Put down what you carry: there, or here where you are. */
  | { do: "put"; f: number; x: number }
  | { do: "drop" }
  | { do: "self" }
  | { do: "hold"; isOn: boolean }
  | { do: "stick"; x: number; y: number; isRun: boolean }
  | { do: "squeak"; isRun: boolean }
  | { do: "home"; isRun: boolean };

export type Ending = "caught" | "kettle" | "home";

export type RoundEvent =
  | { is: "hunt" }
  | { is: "fold"; kind: KindId | null }
  | { is: "hid"; spot: SpotId }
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
  | { is: "gasp"; at: Place; how: Found }
  | { is: "dart"; at: Place }
  | { is: "lost"; at: Place }
  | { is: "sawSecret"; at: Place }
  | { is: "wag"; at: Place }
  | { is: "chime"; at: Place }
  | { is: "bluff"; at: Place }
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
  /** When she calls "Coo-ee!", and you can't help it. */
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
  /** How often she looks in a hiding place she comes by. */
  habit: number;
  /** How fast a giggle grows. */
  tickle: number;
  clues: readonly ClueKind[];
  hasSpills: boolean;
  hasDog: boolean;
  isBluffer: boolean;
}

export interface Round {
  house: House;
  night: Night;
  seed: number;
  rng: { s: number };
  /** Steps since she began to count. */
  tick: number;
  /** Seconds left of counting. */
  toCount: number;
  /** You are hidden and still: she skips a few. */
  isSettled: boolean;
  settled: number;
  /** Seconds into the hunt. */
  hunted: number;
  calls: number;
  phase: "count" | "hunt" | "over";
  things: Thing[];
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
