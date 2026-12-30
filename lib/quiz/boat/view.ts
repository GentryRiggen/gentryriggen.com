import type { Doodle } from "../doodles";
import type { Nap } from "../levels/view";
import type { Level, SkillId } from "../types";

// What the function and the two pages say to each other about a child's boat:
// a room for every skill, inked in as it is learned. Types only, so a page may
// import it.

/** A day where they are: "2026-12-04". */
export type Day = string;

/** A question as it is remembered on the boat. */
export interface Sheet {
  /** "why the dog barked" */
  about: string;
  doodle: Doodle;
  /** Not there when nobody knows which day it was. */
  day?: Day;
  /** The answer, and only while it won't be asked again for real. */
  page?: string;
}

/**
 * One thing they can do, or could. got: right once, and still drying. done:
 * right on two different days. next: the one to go for. far: a good way on.
 */
export interface PathStep {
  /** "Read words with ch" */
  can: string;
  is: "done" | "got" | "next" | "later" | "far";
  /** The last day they got it. */
  day?: Day;
}

export interface KidRoom {
  /**
   * How much ink there is in it. none: never asked. line: asked, and still
   * drying. full: right on two different days.
   */
  ink: "none" | "line" | "full";
  /** They told Dunno where he went wrong. */
  isTold: boolean;
  /** Harder ones got as well: one for every grade past the first. */
  more: 0 | 1 | 2;
  /** The last day they got one, while it is still drying. */
  rightOn?: Day;
  /** One that stumped them. */
  then?: Sheet;
  /** The very same one after `then`, or else the last one they got. */
  now?: Sheet;
  told?: Omit<Sheet, "page">;
  /** It is ahead of the others, and has a nap while they catch up. */
  isResting?: boolean;
  /** There is one that is new or due, and they may ask for it. */
  mayAsk?: boolean;
  /** Where they were, are and could be. Not there from an older function. */
  path?: PathStep[];
  /** They did, and it comes in their next round. */
  isAsked?: boolean;
}

/** What GET /kids/:id/boat answers. Nothing in it is anybody else's. */
export interface KidBoat {
  rooms: Record<SkillId, KidRoom>;
  /** The room to ink in next. null: there is nothing new to ask today in any. */
  next: SkillId | null;
  /** Harder ones come from now on. Only until their next round is begun. */
  up?: SkillId;
  /**
   * What the last approved round showed they can do, that they couldn't before.
   * Not there from an older function.
   */
  fresh?: string[];
}

export type Mark =
  /** No day: nobody knows which it was. */
  { is: "yes"; day?: Day } | { is: "not_yet" } | { is: "not_asked" };

export interface GrownSkill {
  level: Level | null;
  /** A right answer. */
  got: Mark;
  /** Another on a later day. */
  still: Mark;
  /** Put Dunno right. */
  told: Mark;
  /** How the last few went, the newest last. */
  lately: ("knew" | "learned" | "not_yet")[];
  /** What still stumps them, the newest first. */
  stumps: string[];
  /**
   * There is no question about it at their level. An older function says
   * nothing, and then there may be some.
   */
  isEmpty?: boolean;
  /** It rests, or would if nobody had woken it. */
  nap?: Nap;
}

/** What GET /parent/kids/:id/boat answers. */
export interface GrownBoat {
  /** Just what the child gets. */
  sees: KidBoat;
  skills: Record<SkillId, GrownSkill>;
  /** Where help is needed most, the worst first. */
  help: SkillId[];
  /** What goes well, the best first. */
  flying: SkillId[];
}
