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
 * narrated (0.87.0). 0.88.0 retold it on the late show without a bump:
 * those who saw 0.87.0 aren't made to sit through it again.
 */
export const ORIGIN_REV = 2;

/**
 * The opening (0.88.0, docs/superpowers/specs/
 * 2026-12-20-hardpoint-opening-design.md, "0.88.0: the late show"): Teller
 * on his late show tonight, a little after two, telling his few listeners
 * about the war, the night every Walker stopped and the twenty years since,
 * until a storm opens a farmer's field and you go down. His signal dies in
 * the salt (the Stall came over the air; rock is what saved her), so the
 * cavern has no voice. He never says who flew her.
 */
export type OpeningPart = "war" | "stall" | "salt";

export type OpeningBeatId =
  | "tune"
  | "step"
  | "fog"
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
  | "frames"
  | "climb"
  | "lit";

/** A painted place: the salt film's (plain, morning, salt, cavern, frames) and the opening's own. */
export type OpeningPlace =
  | "cup"
  | "fog"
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
  /** A word laid low over the picture, read by lamplight. */
  stamp?: string;
  /** null: black. */
  place: OpeningPlace | null;
  you?: YouPose;
  /** How long a beat with no line lasts. */
  ms?: number;
}

export const OPENING: readonly OpeningBeat[] = [
  // Held on black until you tune in: that tap is what lets iOS play sound,
  // so the late show never starts unheard.
  { id: "tune", part: "war", line: null, place: null },
  {
    id: "step",
    part: "war",
    line: "I kept a cup of water on the sill. It heard them first.",
    place: "cup",
  },
  {
    id: "fog",
    part: "war",
    line: null,
    place: "fog",
    you: "kid-ditch",
    ms: 1900,
  },
  {
    id: "town",
    part: "war",
    line: "Nineteen years the Walkers fought over wells and bridges.",
    place: "town",
  },
  {
    id: "road",
    part: "war",
    line: "We lived at the wells and bridges.",
    place: "road",
    you: "kid-road",
  },
  {
    id: "knelt",
    part: "war",
    line: "Then one knelt over a town and took the shelling on its back.",
    place: "knelt",
    you: "kid-hill",
  },
  {
    id: "nobody",
    part: "war",
    line: "Nobody's ever said who flew it. One caller that night. No name. Asked for something slow.",
    place: "knelt",
    you: "kid-hill",
  },
  {
    id: "march",
    part: "stall",
    line: "The next night, about this time, every Walker on the continent stopped.",
    card: "02:14",
    place: "march",
  },
  { id: "dark", part: "stall", line: null, place: "march-dark", ms: 3000 },
  {
    id: "after",
    part: "stall",
    line: "Twenty years. They're still where they stopped.",
    place: "after",
  },
  {
    id: "climber",
    part: "stall",
    line: "Some of you grew up prying plate off them. Copper first.",
    place: "wreck",
    you: "climber",
  },
  {
    id: "hardpoint",
    part: "stall",
    line: "A few were underground that night. They still walk. Hold one and you hold the well. That's a hardpoint.",
    place: "pumps",
  },
  {
    id: "surveys",
    part: "stall",
    line: "Every hole's been dug. Nobody ever found the one that knelt. Somebody put it away.",
    place: "surveys",
  },
  {
    id: "storm",
    part: "salt",
    line: "Last night's storm took the bottom out of a farmer's field.",
    place: "plain",
  },
  {
    id: "hole",
    part: "salt",
    line: "The farmer says keep off.",
    place: "morning",
  },
  {
    id: "rope",
    part: "salt",
    line: "I'd do as she says. Here's something slow.",
    place: "lip",
    you: "lamp",
  },
  { id: "salt", part: "salt", line: null, place: "salt", ms: 2600 },
  { id: "shape", part: "salt", line: null, place: "cavern", ms: 3200 },
  {
    id: "frames",
    part: "salt",
    line: null,
    stamp: "Meridian",
    place: "frames",
    ms: 3600,
  },
  { id: "climb", part: "salt", line: null, place: "cavern", you: "back" },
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

/**
 * Told again once (0.69.0): a save that found its Walker before the salt
 * (it has a first faction, so it saw the field) and hasn't seen this.
 */
export function shouldRetellOrigin(
  save: Pick<SaveData, "career" | "origin">
): boolean {
  return save.career.first !== null && save.origin < ORIGIN_REV;
}
