import type { Box, Pose, Room, Stop, Surface } from "../../types";

/**
 * The great hall of the museum, in metres: x to the right, z to you, y up.
 * Seen from outside it is open to the front. You begin at the left end, his
 * bone is at the right end, and his stand is in the middle. This is all there
 * is to it: scripts/tattletale-rooms/museum builds the picture from it.
 */
export const WIDE = 14;
export const DEEP = 9;
export const HIGH = 8.4;

/** Where he stood until tonight, and where his bone belongs. */
export const STAND = { x0: 5.3, x1: 8.7, z0: 3.5, z1: 5.5, y: 0.26 };
/** His bone, on its cushion at the far end: in nobody's way. */
export const CUSHION = { x: 13.05, z: 4.5, y: 0.11, r: 0.36 };
/** Where he puts you down. */
export const START = { x: 1.3, z: 4.6 };

const PILLARS_X = [2.6, 5.5, 8.5, 11.4] as const;
/** The far row, and the near one: cut off low when you look from outside. */
export const ROWS = { far: 2.0, near: 7.0 };
export const PILLAR = 0.28;
/** So much is left of the near ones, from outside. */
export const STUMP = 0.9;

const box = (
  id: string,
  x: readonly [number, number],
  y: readonly [number, number],
  z: readonly [number, number],
  look: string
): Box => ({
  id,
  x0: x[0],
  x1: x[1],
  y0: y[0],
  y1: y[1],
  z0: z[0],
  z1: z[1],
  look,
});
const about = (
  id: string,
  x: number,
  z: number,
  hx: number,
  hz: number,
  tall: number,
  look: string
): Box => box(id, [x - hx, x + hx], [0, tall], [z - hz, z + hz], look);

/** What things stand on: by its middle, half its size, and how tall. */
const PLINTHS = [
  // In line with the pillars, low and long: a row of things on each.
  about("row-a", 4.05, ROWS.far, 0.78, 0.25, 0.5, "plinth"),
  about("row-b", 9.95, ROWS.far, 0.78, 0.25, 0.5, "plinth"),
  about("row-c", 4.05, ROWS.near, 0.78, 0.25, 0.5, "plinth"),
  about("row-d", 9.95, ROWS.near, 0.78, 0.25, 0.5, "plinth"),
  // Out on the floor, tall enough to creep behind.
  about("block-a", 1.75, 4.5, 0.22, 0.7, 0.95, "plinth"),
  about("block-b", 3.95, 4.5, 0.27, 0.27, 0.8, "plinth"),
  about("block-c", 10.35, 4.5, 0.27, 0.27, 0.8, "plinth"),
  about("block-d", 11.75, 3.55, 0.27, 0.27, 0.95, "plinth"),
  about("block-e", 11.75, 5.45, 0.27, 0.27, 0.95, "plinth"),
  // Against the ends.
  about("end-a", 0.3, 2.5, 0.28, 0.5, 0.62, "plinth"),
  about("end-b", 0.3, 6.5, 0.28, 0.5, 0.62, "plinth"),
  about("end-c", 13.7, 2.5, 0.28, 0.5, 0.62, "plinth"),
  about("end-d", 13.7, 6.5, 0.28, 0.5, 0.62, "plinth"),
] as const;

/** Glass from here up: nothing to hide behind, and nobody reaches in. */
export const GLASS = { from: 0.82, to: 1.95 };
const CASES_X = [1.3, 4.05, 7, 9.95, 12.7] as const;

export const SOLIDS: readonly Box[] = [
  ...PILLARS_X.flatMap((x, i) => [
    about(`pillar-far-${i}`, x, ROWS.far, PILLAR, PILLAR, 5.9, "pillar"),
    about(`pillar-near-${i}`, x, ROWS.near, PILLAR, PILLAR, 5.9, "pillar"),
  ]),
  ...PLINTHS,
  ...CASES_X.map((x, i) =>
    box(`case-${i}`, [x - 0.8, x + 0.8], [0, GLASS.from], [0.06, 0.66], "case")
  ),
  box(
    "stand",
    [STAND.x0, STAND.x1],
    [0, STAND.y],
    [STAND.z0, STAND.z1],
    "stand"
  ),
];

const QUARTER = Math.PI / 2;
const EDGE = 0.02;
const FACES: Readonly<Record<string, number>> = {
  "end-a": QUARTER,
  "end-b": QUARTER,
  "end-c": -QUARTER,
  "end-d": -QUARTER,
};
export const FLOOR: Surface = {
  id: "floor",
  ground: "floor",
  x0: 0,
  x1: WIDE,
  z0: 0,
  z1: DEEP,
  y: 0,
};
const SHELVES: readonly Surface[] = [
  FLOOR,
  ...PLINTHS.map((p): Surface => ({
    id: p.id,
    ground: "shelf",
    x0: p.x0 + EDGE,
    x1: p.x1 - EDGE,
    z0: p.z0 + EDGE,
    z1: p.z1 - EDGE,
    y: p.y1,
    face: FACES[p.id] ?? 0,
  })),
];

const put = (
  kind: string,
  on: string,
  x: number,
  z: number,
  turn = FACES[on] ?? 0
): { kind: string; pose: Pose } => ({
  kind,
  pose: { x, z, turn, on, y: SHELVES.find((s) => s.id === on)!.y },
});
const row = (
  kinds: readonly string[],
  on: string,
  x: number,
  z: number,
  dx: number,
  dz = 0,
  turn?: number
) => kinds.map((k, i) => put(k, on, x + dx * i, z + dz * i, turn));

/** Everything that stands about tonight, in rows and by its own sort. */
const THINGS: readonly { kind: string; pose: Pose }[] = [
  ...row(["ammonite", "ammonite", "ammonite"], "row-a", 3.55, 2, 0.5),
  ...row(["egg", "egg", "egg", "egg"], "row-b", 9.38, 2, 0.38),
  ...row(["mask", "mask", "mask"], "row-c", 3.55, 7, 0.5),
  ...row(["elephant", "shell", "elephant"], "row-d", 9.4, 7, 0.55),
  put("bust", "block-a", 1.75, 4.05),
  put("bust", "block-a", 1.75, 4.95),
  put("ship", "block-b", 3.95, 4.5),
  put("ship", "block-c", 10.35, 4.5),
  put("bust", "block-d", 11.75, 3.55),
  put("bust", "block-e", 11.75, 5.45),
  put("shell", "end-a", 0.3, 2.5),
  put("shell", "floor", 1.2, 7.75),
  ...row(["egg", "egg"], "end-b", 0.3, 6.28, 0, 0.44),
  ...row(["ammonite", "ammonite"], "end-c", 13.7, 2.28, 0, 0.44),
  ...row(["mask", "mask"], "end-d", 13.7, 6.26, 0, 0.48),
  // On the floor, where you can stand with them.
  ...row(["amphora", "amphora", "amphora"], "floor", 2.35, 1.1, 0.62),
  ...row(["amphora", "amphora"], "floor", 10.75, 5.85, 0, 0.5, 0),
  ...row(["urn", "urn", "urn"], "floor", 5.8, 7.75, 0.6),
  ...row(["urn", "urn"], "floor", 7.9, 1.1, 0.6),
  ...row(["statue", "statue"], "floor", 2.2, 7.9, 0.85),
  ...row(["statue", "statue"], "floor", 11, 1.15, 0.85),
  ...row(["horse", "horse"], "floor", 10.4, 7.9, 0.85),
  put("horse", "floor", 3.2, 3.25),
  put("amphora", "floor", 3.1, 5.75),
  put("urn", "floor", 12.6, 7.6),
  // The rope round his stand.
  ...row(["post", "post", "post", "post"], "floor", 5.05, 3.22, 1.3),
  ...row(["post", "post", "post", "post"], "floor", 5.05, 5.78, 1.3),
];

/** Where he likes to go, and the ways worth looking from there. */
const stop = (id: string, x: number, z: number, ...looks: number[]): Stop => ({
  id,
  x,
  z,
  looks,
});
const STOPS: readonly Stop[] = [
  stop("west", 3.0, 4.0, -QUARTER, 0, Math.PI),
  stop("west-far", 4.7, 2.75, -QUARTER, QUARTER, 0),
  stop("middle-far", 7, 2.6, -QUARTER, QUARTER, 2.62, -2.62),
  stop("east-far", 9.5, 2.8, QUARTER, -QUARTER, 0),
  stop("east", 11.1, 4.5, QUARTER, -QUARTER, 0, Math.PI),
  stop("east-near", 9.5, 6.2, QUARTER, -QUARTER, Math.PI),
  stop("middle-near", 7, 6.4, -QUARTER, QUARTER, 0),
  stop("west-near", 4.7, 6.2, -QUARTER, QUARTER, Math.PI),
  // Round the ends of it, and behind the last of the pillars.
  stop("corner-west-far", 1.7, 2.7, -2.5, 2.5, 0),
  stop("corner-west-near", 1.7, 6.3, -0.64, 0.64, Math.PI),
  stop("corner-east-far", 12.3, 2.7, 2.5, -2.5, 0),
  stop("corner-east-near", 12.3, 6.3, 0.64, -0.64, Math.PI),
];

export const HALL: Room = {
  id: "museum",
  model: "museum",
  bounds: { x0: 0, x1: WIDE, y0: 0, y1: HIGH, z0: 0, z1: DEEP },
  solids: SOLIDS,
  shelves: SHELVES,
  things: THINGS,
  lights: [],
  stops: STOPS,
  spies: STOPS.slice(0, 4).map(({ id, x, z }) => ({ id, x, y: 1.9, z })),
  door: { x: 9.2, z: 2.8, turn: QUARTER },
  start: { ...START, y: 0, turn: QUARTER, on: "floor" },
};
