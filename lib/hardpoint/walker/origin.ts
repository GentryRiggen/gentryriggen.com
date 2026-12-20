/**
 * Where your Walker came from (0.69.0): the first Play's story, told in
 * the salt under a farmer's field (docs/superpowers/specs/
 * 2026-12-17-hardpoint-world-design.md, section 2). It replaced the field
 * story of 0.29.0, and a save that saw that one is told this one once.
 */

import type { SaveData } from "../save";

/**
 * The opening's revision: a save whose `origin` is below it is told the
 * story again, once. 1 is the salt (0.69.0); 2 the war, 02:14 and the salt,
 * narrated (0.87.0).
 */
export const ORIGIN_REV = 2;

/**
 * The opening (0.87.0, docs/superpowers/specs/
 * 2026-12-20-hardpoint-opening-design.md): the war seen from a child's
 * height, the night every Walker stopped, twenty years on, and the salt.
 * Narrated by the farmer, who is never named and never says she flew her.
 */
export type OpeningPart = "war" | "stall" | "salt";

export type OpeningBeatId =
  | "step"
  | "fog"
  | "foot"
  | "town"
  | "road"
  | "knelt"
  | "nobody"
  | "march"
  | "dark"
  | "after"
  | "climber"
  | "hardpoint"
  | "surveys"
  | "storm"
  | "hole"
  | "rope"
  | "salt"
  | "shape"
  | "walker"
  | "frames"
  | "climb"
  | "lit";

/** A painted place: the salt film's (plain, morning, salt, cavern, frames) and the opening's own. */
export type OpeningPlace =
  | "cup"
  | "fog"
  | "foot"
  | "town"
  | "road"
  | "knelt"
  | "march"
  | "march-dark"
  | "after"
  | "wreck"
  | "pumps"
  | "surveys"
  | "plain"
  | "morning"
  | "lip"
  | "salt"
  | "cavern"
  | "frames";

/** You, painted on your own to stand in a place: a child, then grown. */
export type YouPose =
  "kid-ditch" | "kid-road" | "kid-hill" | "climber" | "lamp" | "back";

export const YOU_POSES: readonly YouPose[] = [
  "kid-ditch",
  "kid-road",
  "kid-hill",
  "climber",
  "lamp",
  "back",
];

export interface OpeningBeat {
  id: OpeningBeatId;
  part: OpeningPart;
  /** Spoken and shown; null for a beat that is only pictures. */
  line: string | null;
  /** A title card over black as the beat starts. */
  card?: string;
  /** null: black. */
  place: OpeningPlace | null;
  you?: YouPose;
  /** How long a beat with no line lasts. */
  ms?: number;
}

export const OPENING: readonly OpeningBeat[] = [
  {
    id: "step",
    part: "war",
    line: null,
    card: "Year one",
    place: "cup",
    ms: 3600,
  },
  {
    id: "fog",
    part: "war",
    line: "For nineteen years, the war walked.",
    place: "fog",
    you: "kid-ditch",
  },
  {
    id: "foot",
    part: "war",
    line: "Three storeys of armour and gun, a pilot in the head. Nothing on the ground could stop one.",
    place: "foot",
  },
  {
    id: "town",
    part: "war",
    line: "Only another Walker could. They met where the ground was worth having. The towns were in the way.",
    place: "town",
  },
  {
    id: "road",
    part: "war",
    line: "By the last winter, the plain had more craters than houses, and nobody remembered who'd started it.",
    card: "Year nineteen",
    place: "road",
    you: "kid-road",
  },
  {
    id: "knelt",
    part: "war",
    line: "One night, in the middle of a barrage, one of them knelt down and wouldn't get up.",
    place: "knelt",
    you: "kid-hill",
  },
  {
    id: "nobody",
    part: "war",
    line: "Nobody ever found out who was flying it.",
    place: "knelt",
    you: "kid-hill",
  },
  {
    id: "march",
    part: "stall",
    line: "Two nights later, at fourteen minutes past two, every Walker on the continent stopped.",
    card: "02:14",
    place: "march",
  },
  {
    id: "dark",
    part: "stall",
    line: "Mid-stride. Mid-shot. All of them. The war stopped with them.",
    place: "march-dark",
  },
  {
    id: "after",
    part: "stall",
    line: "They're still out there. Towns grow up round their feet. Some nights, people swear they hum.",
    card: "Twenty years later",
    place: "after",
  },
  {
    id: "climber",
    part: "stall",
    line: "You grew up climbing them. Stripping whatever was left.",
    place: "wreck",
    you: "climber",
  },
  {
    id: "hardpoint",
    part: "stall",
    line: "A few were underground that night. They still walk. Whoever has one holds what's worth holding: a well, a bridge, a pass. They call that a hardpoint.",
    place: "pumps",
  },
  {
    id: "surveys",
    part: "stall",
    line: "Every faction dug for twenty years. The surveys say there are none left to find.",
    place: "surveys",
  },
  {
    id: "storm",
    part: "salt",
    line: "Then a storm took the bottom out of a farmer's field.",
    place: "plain",
  },
  {
    id: "hole",
    part: "salt",
    line: "Underneath was a salt mine nobody had worked in a hundred years. It wasn't on any map.",
    place: "morning",
  },
  {
    id: "rope",
    part: "salt",
    line: "The farmer told everyone to stay back from it. That night, you went down.",
    place: "lip",
    you: "lamp",
  },
  {
    id: "salt",
    part: "salt",
    line: "Two hundred feet of rope. Then salt, white as bone, and quiet as a church.",
    place: "salt",
  },
  {
    id: "shape",
    part: "salt",
    line: "Something kneeling in the dark.",
    place: "cavern",
  },
  {
    id: "walker",
    part: "salt",
    line: "A Walker. Not crashed. Parked. Knelt down carefully, the way you leave something you mean to come back for.",
    place: "cavern",
    you: "back",
  },
  {
    id: "frames",
    part: "salt",
    line: "Behind her, rows of them, stripped bare. No numbers, no colours. One word on every keel: Meridian.",
    place: "frames",
  },
  {
    id: "climb",
    part: "salt",
    line: "Nobody else knows they're down here. Yet.",
    place: "cavern",
    you: "back",
  },
  {
    id: "lit",
    part: "salt",
    line: null,
    place: "cavern",
    you: "back",
    ms: 3700,
  },
];

/** Every line the narrator says, in order. */
export const NARRATOR_LINES: readonly string[] = OPENING.flatMap(({ line }) =>
  line ? [line] : []
);

/** How long a line stays up when nobody says it: long enough to read. */
export function readingMs(line: string): number {
  return 1600 + 55 * line.length;
}

export type SaltBeatId =
  | "stall"
  | "plain"
  | "morning"
  | "rope"
  | "salt"
  | "walker"
  | "frames"
  | "climb"
  | "lit";

export interface SaltBeat {
  id: SaltBeatId;
  /** What it says; null for the last, which is only her eye. */
  line: string | null;
}

/**
 * The story, a line a beat. "climb" waits for Climb in; "lit" is her eye
 * coming on, after it.
 */
export const SALT_STORY: readonly SaltBeat[] = [
  {
    id: "stall",
    line: "The war stopped in one night. Every Walker standing died where it stood.",
  },
  {
    id: "plain",
    line: "Ground worth holding is a hardpoint. Only a working Walker can hold one.",
  },
  {
    id: "morning",
    line: "Twenty years on, a storm dropped half a farmer's field into the old salt workings.",
  },
  { id: "rope", line: "You're the kind who climbs down holes." },
  { id: "salt", line: "Two hundred feet down, your lamp found white salt." },
  { id: "walker", line: "And a Walker, kneeling. Not crashed. Parked." },
  {
    id: "frames",
    line: "Behind her, rows of stripped frames nobody ever logged. Meridian, on every keel.",
  },
  { id: "climb", line: "Nobody else knows they're down here. Yet." },
  { id: "lit", line: null },
];

/**
 * Told again once (0.69.0): a save that found its Walker before the salt
 * (it has a first faction, so it saw the field) and hasn't seen this.
 */
export function shouldRetellOrigin(
  save: Pick<SaveData, "career" | "origin">
): boolean {
  return save.career.first !== null && save.origin < ORIGIN_REV;
}
