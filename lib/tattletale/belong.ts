import type { KindId, SpotKind } from "./types";

/**
 * What looks right beside what. All of it can be seen by looking: what a thing
 * is for, its colour, how tall it is. Gran judges by this (`eye.ts`), and so
 * can anybody.
 */

type Tag =
  | "door"
  | "garden"
  | "toys"
  | "music"
  | "reading"
  | "travel"
  | "soft"
  | "cleaning"
  | "clothes"
  | "tea"
  | "deck"
  | "seat"
  | "wash";

/** What it is used with. Two things that share one of these go together. */
const TAGS: Readonly<Record<KindId, readonly Tag[]>> = {
  chair: ["seat", "reading"],
  lamp: ["reading"],
  teapot: ["tea"],
  umbrellas: ["door"],
  plant: ["garden"],
  teddy: ["toys", "soft"],
  stool: ["seat", "wash"],
  bin: ["cleaning", "wash"],
  clock: ["tea", "reading"],
  books: ["reading", "travel"],
  duck: ["toys", "wash"],
  cushion: ["soft"],
  vase: ["tea", "garden"],
  boots: ["door"],
  pumpkin: ["garden"],
  cello: ["music"],
  hatstand: ["door", "clothes"],
  globe: ["travel", "reading"],
  can: ["garden", "cleaning"],
  dummy: ["clothes"],
  horse: ["toys"],
  gramophone: ["music"],
  wool: ["soft", "clothes"],
  broom: ["cleaning", "door"],
  lifebelt: ["deck"],
  lantern: ["deck", "travel"],
  rope: ["deck"],
  deckchair: ["deck", "seat"],
  hat: ["clothes", "travel"],
  pelican: ["deck"],
  spyglass: ["travel", "deck"],
  accordion: ["music"],
};

/** And what belongs by, on or under a piece of furniture. */
const BY: Readonly<Record<SpotKind, readonly Tag[]>> = {
  curtain: ["garden", "reading"],
  table: ["seat", "cleaning"],
  sofa: ["soft", "reading", "music"],
  coats: ["door", "clothes"],
  understairs: ["door", "cleaning"],
  bath: ["wash"],
  screen: ["clothes"],
  sacks: ["cleaning", "garden"],
  armchair: ["soft", "reading"],
  den: ["toys", "soft"],
  theatre: ["toys", "music"],
  bunk: ["toys", "soft", "deck"],
  counter: ["tea", "seat"],
  sail: ["deck"],
  flags: ["deck", "travel"],
};

const ON_TABLE: readonly Tag[] = ["tea", "reading", "travel"];
const ON_BED: readonly Tag[] = ["soft", "toys"];

type Hue =
  "red" | "orange" | "yellow" | "green" | "blue" | "purple" | "white" | "brown";

/** The colour you would call it from across a room. */
const HUES: Readonly<Record<KindId, Hue>> = {
  chair: "red",
  lamp: "orange",
  teapot: "blue",
  umbrellas: "green",
  plant: "green",
  teddy: "brown",
  stool: "blue",
  bin: "brown",
  clock: "white",
  books: "yellow",
  duck: "yellow",
  cushion: "purple",
  vase: "white",
  boots: "red",
  pumpkin: "orange",
  cello: "brown",
  hatstand: "brown",
  globe: "blue",
  can: "green",
  dummy: "white",
  horse: "white",
  gramophone: "brown",
  wool: "red",
  broom: "brown",
  lifebelt: "red",
  lantern: "yellow",
  rope: "yellow",
  deckchair: "red",
  hat: "blue",
  pelican: "white",
  spyglass: "yellow",
  accordion: "red",
};

const share = (a: readonly Tag[], b: readonly Tag[]): boolean =>
  a.some((t) => b.includes(t));

export const goTogether = (a: KindId, b: KindId): boolean =>
  share(TAGS[a], TAGS[b]);

export const goesBy = (kind: KindId, spot: SpotKind): boolean =>
  share(TAGS[kind], BY[spot]);

export const goesOn = (kind: KindId, isBed: boolean): boolean =>
  share(TAGS[kind], isBed ? ON_BED : ON_TABLE);

export const isSameColor = (a: KindId, b: KindId): boolean =>
  HUES[a] === HUES[b];

/** The same from every side: nobody can say which way it is turned. */
const ROUND: ReadonlySet<KindId> = new Set<KindId>([
  "lamp",
  "plant",
  "umbrellas",
  "stool",
  "bin",
  "vase",
  "pumpkin",
  "hatstand",
  "globe",
  "wool",
  "broom",
  "lantern",
  "rope",
]);
export const hasFront = (kind: KindId): boolean => !ROUND.has(kind);
