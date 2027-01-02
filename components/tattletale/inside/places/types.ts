import type { ComponentType, RefObject } from "react";
import type { Group, Mesh } from "three";
import type { Gaze, Seen } from "@/lib/tattletale/inside/types";
import type { Cue } from "@/lib/tattletale/voice/script";
import type { Noise } from "../../audio/noises";
import type { HideRoundProps } from "../HideRound";
import type { Look, LookMaker } from "../engine/look";
import type { Play } from "../engine/play";
import type { Stage } from "../engine/Stage";

/** What the seeker is up to, for whoever draws them. */
export interface Doing {
  /** What they poke, from the middle of it, or null. */
  poke: { x: number; y: number; z: number } | null;
  /** They have stopped to look at something. */
  isStaring: boolean;
  isCounting: boolean;
  /** What they are up to, in the place's own words, if the game is them. */
  mood?: string;
}

/** Whoever looks for you, in the room. */
export interface SeekerBody {
  readonly root: Group;
  /** They are there all the time, before anybody seeks and after. */
  readonly isAlways?: boolean;
  /** True if they look any different. */
  update(dt: number, eye: Gaze, doing: Doing): boolean;
  dispose(): void;
}

/** When whoever seeks says something, if it is the game that seeks. */
export type Says =
  /** Here they come; out for a walk; stopped to look at something. */
  | "come"
  | "call"
  | "stare"
  /** They heard that; it was only a thing; it was you. */
  | "heard"
  | "wrong"
  | "found"
  /** At the end: they got you, or they never did. */
  | "won"
  | "lost"
  /** A round begins: it is your turn to hide, or to look. */
  | "hide"
  | "seek"
  /** A photo that is worth one star, and one that is worth all five. */
  | "poor"
  | "fine";

export interface PlaceSounds {
  /** A line of lib/tattletale/voice for each, or nothing is said. */
  says: Partial<Record<Says, Cue>>;
  /** One, two, three, out loud; if not, `noises.count` for each. */
  isCounting: boolean;
  noises: {
    /** A step of theirs, one number they count, and a poke. */
    step: Noise;
    count: Noise;
    poke: Noise;
  } & Partial<Record<Says, Noise>>;
}

/** What a place of its own needs on the screen, over the room. */
export interface OverProps {
  play: Play;
  seen: Seen;
  stage: RefObject<Stage | null>;
}

/** Something in the room that the rules keep in `extra`: a bone, say. */
export interface Extras {
  readonly root: Group;
  /** True if it looks any different. */
  update(dt: number, seen: Seen): boolean;
  dispose(): void;
}

/**
 * How a place looks and sounds: the other half of its `Place` in
 * lib/tattletale/inside/places. Fetched only once somebody plays there.
 */
export interface PlaceLook {
  look: LookMaker;
  /** `tall` is how high their eyes are; `shade` the soft dark under them. */
  seeker(look: Look, tall: number, shade: Mesh): SeekerBody;
  sounds: PlaceSounds;
  extras?(look: Look): Extras;
  /** The whole screen for whoever hides, where hiding is another thing. */
  Hide?: ComponentType<HideRoundProps>;
  /** How it ended for whoever looked, in few words, if it isn't the usual. */
  tale?(seen: Seen): { title: string; photo: string; say: Cue } | null;
  /** Buttons, while you are looked for, or look: on both sides' screens. */
  Over?: ComponentType<OverProps>;
}
