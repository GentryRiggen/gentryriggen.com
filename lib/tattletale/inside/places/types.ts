import type { Fit, FitAbout } from "../belong";
import type { Mind } from "../brain";
import type { Hid } from "../seeking";
import type { Spot } from "../way";
import type { Rng } from "../../rng";
import type {
  Ground,
  Input,
  KindId,
  PlayerId,
  Pose,
  Room,
  Rules,
  Seen,
  State,
  Thing,
} from "../types";

/**
 * A place to play hide and seek in: its room, what there is to be in it, and
 * who looks for you. Pure data and functions; how it looks is the same place
 * in components/tattletale/inside/places. How to add one: README.md.
 */
export type PlaceId = "gran" | "museum" | "armoury";

export interface Habit {
  /** Where one is kept, best first. */
  on: readonly Ground[];
  /** The same from every side: nobody can say which way it faces. */
  isRound?: boolean;
  /** What else looks right beside it. */
  with?: readonly string[];
}

/** One sort of thing that you can be here. */
export interface Kind {
  /** As big as it is drawn, beside how it was made. */
  size: number;
  habit: Habit;
  /**
   * The room it takes up: a few boxes, one on top of the other. Bottom, top,
   * then from and to in x and in z, in metres.
   */
  bodies: readonly (readonly number[])[];
  /** What it is called, unless it is one of Gran's: "A ship in a bottle". */
  name?: string;
}

export interface About {
  thing: Thing;
  /** How odd it is where it stands, 0 to 1: loud, and not at home there. */
  odd: number;
  fit: Fit;
  /** How much of it can be seen from here, 0 to 1. */
  shown: number;
  /** How far off it is, and how far from the middle of what they see. */
  gap: number;
  across: number;
  seen: Seen;
  /** Where the last noise was. */
  noise: Spot | null;
}

/**
 * How much it catches the eye, for a second of it: at about 1.25 they go and
 * see. Asked of each thing in sight, ten times a second. `usual` in ./usual.ts
 * is Gran's.
 */
export type Sense = (about: About) => number;

/** How they look for you: `think` in ../brain.ts, unless the place says. */
export type Think = (
  seen: Seen,
  glare: Readonly<Record<number, number>>,
  mind: Mind,
  dt: number
) => Input;

export interface PlaceSeeker {
  /** "Gran", for the few words that name them. */
  name: string;
  they: "She" | "He" | "It";
  /** How high their eyes are, how fast they walk, and wrong pokes allowed. */
  eye: number;
  walk: number;
  pokes: number;
  sense: Sense;
  think?: Think;
  /** In a word, what they are up to, where `think` is the place's own. */
  doing?: (mind: Mind) => string;
  /** You, when it is you who looks: a child's eyes and legs, if not said. */
  asYou?: { eye: number; walk: number };
}

/**
 * What the game's own hider does as you look for it, told no more than a
 * player's own iPad would be.
 */
export type Act = (seen: Seen, dt: number) => Input;

export interface Place {
  id: PlaceId;
  /** On the title: "The museum". */
  title: string;
  /** All of it, in one word for the sign that takes you out: "museum". */
  whole: string;
  room: Room;
  kinds: Readonly<Record<string, Kind>>;
  seeker: PlaceSeeker;
  /** Whatever of the rules is another way here, whoever looks. */
  rules?: Partial<Rules>;
  /**
   * Where hiding isn't only standing still: what whoever you look for does
   * (`level` as in ../seeking.ts), and whatever of the rules is another way
   * when it is you who looks.
   */
  hides?: {
    act: (dice: Rng, level: number) => Act;
    rules?: Partial<Rules>;
  };
  /** What makes a good place to stand here, if it isn't what it is at Gran's. */
  fit?: (fit: Fit, about: FitAbout) => Fit;

  /** Not with a friend, each on their own iPad: not yet, anyway. */
  isAlone?: boolean;

  // A rule of its own. What it keeps is `State.extra`: plain JSON.

  /**
   * As a round is made. `level` is 0 the first time, a little more when you
   * win on this device and less when you don't (3 at most; ../hiding.ts).
   */
  begin?: (s: State, level: number) => void;
  /** Where the game hides when you seek, if not by `hideAway` in ../tuck.ts. */
  tuck?: (
    s: State,
    key: number,
    dice: Rng,
    /** What it was last time and on what: not the same again. */
    last: Hid | null
  ) => { be: KindId; stand: Pose } | null;
  /** In every step, after everybody has done what they do. True: it is over. */
  turn?: (
    s: State,
    inputs: Readonly<Partial<Record<PlayerId, Input>>>,
    dt: number
  ) => boolean | void;
  /** Somebody was found. True: they are still in it (carried back, say). */
  caught?: (s: State, who: PlayerId) => boolean;
  /**
   * What of `extra` that player's device may be told. To whoever seeks it must
   * never say who is who: the same names in the same order, numbers rounded.
   */
  tell?: (s: State, to: PlayerId) => unknown;
  /**
   * What `tell` gives is like this, whole and in bounds. It comes off the wire
   * from a stranger's iPad, maybe: a view with any other is thrown away, and
   * so is one with an `extra` at all where nobody says what it should be.
   */
  isExtra?: (v: unknown) => boolean;
}
