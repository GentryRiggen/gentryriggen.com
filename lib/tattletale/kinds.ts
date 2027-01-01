import type { KindId, RoomId, UseId } from "./types";

/** Everything in the house that you can be. */
export interface Kind {
  /** Half its width, and its height, in units (you are about 1.1 tall). */
  half: number;
  tall: number;
  size: "small" | "middle" | "big";
  /** Rooms where nobody would look twice. */
  rooms: readonly RoomId[];
  /** It lives on a table, and looks silly on the floor. */
  isTable?: boolean;
  use: UseId;
  isLight?: boolean;
}

export const KINDS: Readonly<Record<KindId, Kind>> = {
  chair: {
    half: 0.3,
    tall: 1,
    size: "middle",
    rooms: ["kitchen", "living", "bedroom", "children"],
    use: "sit",
  },
  lamp: {
    half: 0.26,
    tall: 1.65,
    size: "big",
    rooms: ["living", "bedroom", "landing", "children"],
    use: "switch",
    isLight: true,
  },
  teapot: {
    half: 0.25,
    tall: 0.4,
    size: "small",
    rooms: ["kitchen", "living", "pantry"],
    isTable: true,
    use: "pour",
  },
  umbrellas: {
    half: 0.2,
    tall: 0.95,
    size: "middle",
    rooms: ["hall", "landing", "pantry"],
    use: "drop",
  },
  plant: {
    half: 0.3,
    tall: 1.15,
    size: "middle",
    rooms: ["bedroom", "living", "landing", "hall", "bathroom"],
    use: "water",
  },
  teddy: {
    half: 0.32,
    tall: 0.8,
    size: "middle",
    rooms: ["living", "children", "bedroom", "attic"],
    use: "hug",
  },
  stool: {
    half: 0.24,
    tall: 0.62,
    size: "middle",
    rooms: ["kitchen", "bathroom", "pantry", "attic"],
    use: "sit",
  },
  bin: {
    half: 0.21,
    tall: 0.5,
    size: "small",
    rooms: ["kitchen", "children", "bedroom", "living", "bathroom"],
    use: "bin",
  },
  clock: {
    half: 0.22,
    tall: 0.46,
    size: "small",
    rooms: ["kitchen", "living", "bedroom", "landing"],
    isTable: true,
    use: "wind",
  },
  books: {
    half: 0.24,
    tall: 0.46,
    size: "small",
    rooms: ["children", "bedroom", "living", "attic"],
    use: "read",
  },
  duck: {
    half: 0.2,
    tall: 0.36,
    size: "small",
    rooms: ["bathroom", "children", "kitchen"],
    use: "squeak",
  },
  cushion: {
    half: 0.26,
    tall: 0.42,
    size: "small",
    rooms: ["living", "bedroom", "children"],
    isTable: true,
    use: "plump",
  },
  vase: {
    half: 0.18,
    tall: 0.56,
    size: "small",
    rooms: ["kitchen", "bedroom", "living", "landing", "hall"],
    isTable: true,
    use: "dust",
  },
  boots: {
    half: 0.24,
    tall: 0.56,
    size: "small",
    rooms: ["hall", "pantry", "landing"],
    use: "shake",
  },
  pumpkin: {
    half: 0.32,
    tall: 0.55,
    size: "middle",
    rooms: ["pantry", "kitchen", "hall"],
    use: "knock",
  },
  cello: {
    half: 0.3,
    tall: 1.55,
    size: "big",
    rooms: ["living", "attic", "children"],
    use: "play",
  },
  hatstand: {
    half: 0.28,
    tall: 1.7,
    size: "big",
    rooms: ["hall", "bedroom", "landing"],
    use: "hang",
  },
  globe: {
    half: 0.28,
    tall: 0.8,
    size: "middle",
    rooms: ["children", "attic", "living"],
    use: "spin",
  },
  can: {
    half: 0.3,
    tall: 0.48,
    size: "small",
    rooms: ["kitchen", "pantry", "bathroom", "landing"],
    use: "water",
  },
  dummy: {
    half: 0.26,
    tall: 1.5,
    size: "big",
    rooms: ["attic", "bedroom", "landing"],
    use: "dress",
  },
  horse: {
    half: 0.48,
    tall: 1,
    size: "big",
    rooms: ["children", "attic", "living"],
    use: "rock",
  },
  gramophone: {
    half: 0.32,
    tall: 0.95,
    size: "middle",
    rooms: ["attic", "living", "bedroom"],
    use: "wind",
  },
  wool: {
    half: 0.24,
    tall: 0.42,
    size: "small",
    rooms: ["living", "bedroom", "attic"],
    use: "plump",
  },
  broom: {
    half: 0.18,
    tall: 1.45,
    size: "big",
    rooms: ["pantry", "kitchen", "hall"],
    use: "sweep",
  },
};

export const KIND_IDS = Object.keys(KINDS) as KindId[];

export const suits = (kind: KindId, room: RoomId): boolean =>
  KINDS[kind].rooms.includes(room);

/** How fast a giggle grows, and how fast it shuffles. */
export const SIZES = {
  small: { tickle: 1.35, shuffle: 1.75 },
  middle: { tickle: 1, shuffle: 1.55 },
  big: { tickle: 0.75, shuffle: 1.3 },
} as const;
