import { poseidon, BALLROOM } from "../ships/poseidon";
import type { V2 } from "../walk/types";
import {
  cabinCorridor,
  createRoomBuilder,
  domedSaloon,
  tableSet,
  type RoomInfo,
} from "./liner";
import type {
  Furniture,
  InteriorLink,
  InteriorMap,
  Room,
  RoomEntry,
  RoomLook,
  ShutDoor,
} from "./types";

/**
 * The Poseidon's rooms (1.27), her first, built on the Concordia's pieces
 * and the liner templates. Her model's blocks decide where they stand
 * (`components/shipwreck/model/poseidonRecipe.ts`): the ballroom's drum on
 * deck 12, and the pool deck's house aft (x -112..-24, y ±14, decks 12 and
 * 13, the sun deck on its roof). Positions are her game decks (`spec.decks`).
 *
 * - **The ballroom** (deck 12; a deck room, walked as an open deck and
 *   never closed): round, a 24-sided glass wall inside her drum (14.0 m
 *   from the middle to each wall), the glass dome over it (the kit draws
 *   both see-through), a dance floor in the middle (the `dance-floor`
 *   piece), twelve tables round the edge and a glass door at the bow, the
 *   stern and each side (stairs from the open deck, `poseidonDecks.ts`).
 * - **The atrium** (decks 12 and 13, in the pool deck's house, x -56..-30):
 *   the Lusitania's `domedSaloon` template in cream and marble: a floor
 *   and a gallery round an open well under a dome, a stair from the gallery
 *   to the floor; a door from each side of the open deck.
 * - **The cabin corridor** (deck 12, aft of the funnel's casing, x
 *   -109..-83) with six inside cabins off its port side, a door from the
 *   starboard deck.
 *
 * Rulings (each can be revisited):
 * - Her rooms close at 20° of heel (`closeAtHeelDeg`) and her walk ends at
 *   30°: the wave rolls her 190° in 25 s, so there is no time to be on a
 *   lean deck. Keel up she is walked in her ballroom only (the turned
 *   frame: `walk/upsideDown.ts`).
 * - The ballroom's walls are the 24-gon's, inside the drum's 14.4 m radius,
 *   and its dome is 13.5 m across the foot (the model's is 14.4 m).
 * - Every layout is invented on the real spaces' sizes (atrium, cabins).
 */

const spec = poseidon;
const b = createRoomBuilder(spec);
const Q = Math.PI / 2;

// --- Looks ----------------------------------------------------------------------

const MARBLE: RoomLook = {
  finish: "cream",
  floor: "marble",
  lamp: "downlight",
};
const GALLERY: RoomLook = {
  finish: "cream",
  floor: "cabin-carpet",
  lamp: "downlight",
};
const CARPET: RoomLook = {
  finish: "cream",
  floor: "cabin-carpet",
  lamp: "downlight",
};
const CABIN: RoomLook = {
  finish: "cabin-veneer",
  floor: "cabin-carpet",
  lamp: "downlight",
};

// --- The ballroom ----------------------------------------------------------------

/** The drum's middle (the model's `ballX`) and the walls' distance from it. */
export const BALLROOM_C: V2 = [(BALLROOM.fromX + BALLROOM.toX) / 2, 0];
/** Middle to the middle of each wall (the 24-gon's apothem). */
export const BALLROOM_APOTHEM_M = 14.0;
const SIDES = 24;
const VERTEX_R = BALLROOM_APOTHEM_M / Math.cos(Math.PI / SIDES);
const round3 = (v: number) => Math.round(v * 1000) / 1000;
/** At `deg` round from the bow (0), `r` out from the middle. */
const polar = (deg: number, r: number): V2 => [
  round3(BALLROOM_C[0] + r * Math.cos((deg * Math.PI) / 180)),
  round3(r * Math.sin((deg * Math.PI) / 180)),
];

/** Counter-clockwise from 7.5°, so a wall's middle stands at every 15°. */
const ballroomOutline: V2[] = Array.from({ length: SIDES }, (_, i) =>
  polar(i * (360 / SIDES) + 180 / SIDES, VERTEX_R)
);

/** The eaves: the drum's height less its sill (the model's `drumH`). */
export const BALLROOM_EAVES_M = 5.1;
/** The dome's foot radius and rise (the model's, drawn in to fit the walls). */
export const BALLROOM_DOME = { a: 13.5, b: 13.5, rise: 8.4 };

const ballroom: Room = {
  id: "ballroom",
  kind: "pool-hall",
  deck: "12",
  outline: ballroomOutline,
  ceilingM: BALLROOM_EAVES_M,
  zone: "ballroom",
  look: {
    finish: "glass",
    floor: "marble",
    lamp: "ceiling",
    dome: { at: BALLROOM_C, ...BALLROOM_DOME },
  },
  water: "sea",
  deckRoom: true,
};

/** A glass door's middle, `deg` round from the bow, and the way it faces. */
const ballroomDoor = (deg: number): ShutDoor => ({
  room: "ballroom",
  at: polar(deg, BALLROOM_APOTHEM_M),
  facing: ((deg + 180) * Math.PI) / 180,
  style: "glass",
});
/** Bow, port, stern, starboard. */
export const BALLROOM_DOOR_DEGS = [0, 90, 180, 270] as const;
const ballroomDoors = BALLROOM_DOOR_DEGS.map(ballroomDoor);

const TABLE_R = 9.8;
const ballroomFurniture: Furniture[] = [
  { room: "ballroom", piece: "dance-floor", at: BALLROOM_C, yaw: 0 },
  // Twelve tables round the edge, clear of the doors (every 30° from 15°).
  ...Array.from({ length: 12 }, (_, i) =>
    tableSet("ballroom", polar(15 + i * 30, TABLE_R))
  ).flat(),
  ...ballroomDoors.map((d): Furniture => ({
    room: "ballroom",
    piece: "exit-sign",
    at: d.at,
    yaw: d.facing,
  })),
];

// --- The atrium (decks 12 and 13, in the pool deck's house) ---------------------

const ATRIUM = { x0: -56, x1: -30, halfY: 13 } as const;
const WELL = { x0: -46.2, x1: -39.8, halfY: 3 } as const;
const atriumDressing = domedSaloon(b, {
  prefix: "atr",
  zone: "atrium",
  floorDeck: "12",
  galleryDeck: "13",
  x0: ATRIUM.x0,
  x1: ATRIUM.x1,
  halfY: ATRIUM.halfY,
  well: WELL,
  stair: { widthM: 1.2, lengthM: 3 },
  ceilingM: 2.5,
  floorLook: MARBLE,
  galleryLook: GALLERY,
  wellLook: MARBLE,
});

// --- The cabin corridor (deck 12, aft of the funnel) ---------------------------------

const CORRIDOR_Y = -12;
const CORRIDOR_W = 1.8;
const CABIN_W = 4;
const CABIN_DEPTH = 5;
const CABIN_X0S = [-108, -104, -100, -96, -92, -88] as const;
const corridorInfo: RoomInfo = {
  kind: "corridor",
  deck: "12",
  ceilingM: 2.5,
  zone: "cabins",
  look: CARPET,
};
const cabinInfo: RoomInfo = {
  kind: "stateroom",
  deck: "12",
  ceilingM: 2.5,
  zone: "cabins",
  look: CABIN,
};
cabinCorridor(b, {
  id: "cabin-corridor",
  from: [-83, CORRIDOR_Y],
  to: [-109, CORRIDOR_Y],
  width: CORRIDOR_W,
  info: corridorInfo,
  side: "port",
  depthM: CABIN_DEPTH,
  doorWidth: 1.1,
  cabins: CABIN_X0S.map((x0, i) => ({
    id: `cabin-${i + 1}`,
    x0,
    x1: x0 + CABIN_W,
    info: cabinInfo,
  })),
});

const rooms = b.build();
const seams = b.seams;

// --- Deck doors ------------------------------------------------------------------

/** The house's face (|y|) and a door's outside end 0.45 m off it. */
export const HOUSE_HALF_Y = 14;
const FACE_OUT = HOUSE_HALF_Y + 0.45;
const links: InteriorLink[] = [
  {
    id: "atrium-door-port",
    kind: "door",
    from: { area: "deck-12", at: [-43, FACE_OUT] },
    to: { area: "atr-floor-port", at: [-43, 12] },
    widthM: 1.4,
  },
  {
    id: "atrium-door-starboard",
    kind: "door",
    from: { area: "deck-12", at: [-43, -FACE_OUT] },
    to: { area: "atr-floor-starboard", at: [-43, -12] },
    widthM: 1.4,
  },
  {
    id: "cabin-door",
    kind: "door",
    from: { area: "deck-12", at: [-96, -FACE_OUT] },
    to: { area: "cabin-corridor", at: [-96, CORRIDOR_Y] },
    widthM: 1.2,
  },
];

// --- Furniture ---------------------------------------------------------------------

/** A cabin: twin beds heads to the far wall, a desk and a TV on the east wall. */
const cabinFurniture = (id: string, x0: number): Furniture[] => {
  const far = CORRIDOR_Y + CORRIDOR_W / 2 + CABIN_DEPTH;
  return [
    {
      room: id,
      piece: "cabin-bed",
      at: [x0 + 0.6, far - 1],
      yaw: Q,
      blocks: true,
    },
    {
      room: id,
      piece: "cabin-bed",
      at: [x0 + 1.5, far - 1],
      yaw: Q,
      blocks: true,
    },
    {
      room: id,
      piece: "desk",
      at: [x0 + CABIN_W - 0.25, far - 1.2],
      yaw: Math.PI,
      blocks: true,
    },
    { room: id, piece: "tv", at: [x0 + 3.0, far], yaw: -Q },
  ];
};

const atriumTables = (part: "port" | "starboard"): Furniture[] => {
  const y = (part === "port" ? 1 : -1) * 8;
  return [-53, -49, -37, -33].flatMap((x) =>
    tableSet(`atr-floor-${part}`, [x, y], ["w", "e"])
  );
};

const furniture: Furniture[] = [
  ...ballroomFurniture,
  ...atriumDressing.furniture,
  ...atriumTables("port"),
  ...atriumTables("starboard"),
  {
    room: "cabin-corridor",
    piece: "exit-sign",
    at: [-83, CORRIDOR_Y],
    yaw: Math.PI,
  },
  {
    room: "cabin-corridor",
    piece: "exit-sign",
    at: [-109, CORRIDOR_Y],
    yaw: 0,
  },
  ...CABIN_X0S.flatMap((x0, i) => cabinFurniture(`cabin-${i + 1}`, x0)),
];

const shutDoors: ShutDoor[] = [
  ...ballroomDoors,
  { room: "cabin-corridor", at: [-109, CORRIDOR_Y], facing: 0, style: "white" },
];

// --- Start inside ------------------------------------------------------------------

/** The camera picker's rooms (the ballroom is a deck spot, `poseidonDecks.ts`). */
const entries: RoomEntry[] = [
  {
    id: "atrium",
    label: "Atrium",
    icon: "atrium",
    room: "atr-well",
    at: [-41, -1],
    yaw: Math.PI,
  },
  {
    id: "cabin",
    label: "Cabin",
    icon: "stateroom",
    room: "cabin-1",
    at: [CABIN_X0S[0] + 2, -9.5],
    yaw: Q,
  },
];

export const POSEIDON_INTERIOR: InteriorMap = {
  ship: "poseidon",
  rooms: [ballroom, ...rooms],
  seams,
  links,
  shutDoors,
  furniture,
  entries,
  closeAtHeelDeg: 20,
  emergencyFlicker: true,
};
