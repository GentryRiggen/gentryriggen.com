import { carpathia } from "../ships/carpathia";
import { CARPATHIA_WALK } from "../walk/carpathiaDecks";
import { cabin, corridor, flight } from "./kit";
import {
  cabinCorridor,
  createRoomBuilder,
  grandStaircase,
  houseDoors,
  tableSet,
  TREADS_LOOK,
  type RoomInfo,
} from "./liner";
import type {
  Furniture,
  InteriorLink,
  InteriorMap,
  RoomEntry,
  RoomLook,
  ShutDoor,
} from "./types";

/**
 * The Carpathia's rooms (1.23): the small Cunarder that picked up the
 * Titanic's survivors, built on the liner templates (`liner.ts`) and
 * judged by the shared check (`validate.ts`, `allInteriors.test.ts`); her
 * own facts are in `__tests__/carpathiaMap.test.ts`. Roughly right,
 * invented where the plans are thin.
 *
 * - **The main staircase**, in the long deckhouse on the boat deck
 *   (x -27 to -13, the house is 4.2 m a side): one broad flight, a half
 *   landing and twin flights down to the bridge deck, under a skylight.
 *   The flight on down to the upper deck is drawn behind a rope. Deck doors
 *   in the house's port and starboard sides (x -18).
 * - **The dining saloon**, aft of the staircase's foot on the bridge deck
 *   (x -43.5 to -28), a plain panelled room (no dome, no gallery) with
 *   twelve tables and their chairs. A doorway in the foyer's after wall and
 *   a deck door each side from the covered promenade.
 * - **Third class** (1.26), under the bridge house's front: a deck door in
 *   the forward well's after wall, a landing and one flight down to the
 *   main deck, a general room with four long tables and benches, and a short
 *   corridor aft of it with four bunk cabins (two a side).
 * - **A cabin corridor** forward of the foyer, on the starboard side, past
 *   the funnel casing, with five small cabins outboard: a bunk, a washstand
 *   and a wardrobe.
 *
 * Rulings (her plans are thin):
 * - Her saloon is on the bridge deck here; the real one is said to have been
 *   on the upper deck, but the bridge deck is the one with a covered
 *   promenade, so the survivors' blankets and hot drinks can be reached from
 *   the deck. It is a 15.5 by 13.8 m box; the real one was smaller.
 * - The staircase is walked boat deck to bridge deck and roped below; the
 *   real stair was a plainer, steeper companionway.
 * - The corridor and cabins squeeze between the funnel casing (the casing's
 *   width at the bridge deck is a guess: the boat deck's 3.6 m a side) and the
 *   promenade, so the cabins are only 1.8 m deep (two-berth cabins, one
 *   bunk drawn).
 * - Third class is a small corner of her emigrant quarters (the real ones
 *   held hundreds, mostly in open berths forward of the boiler room on the
 *   main deck): one general room and four cabins, plain painted white
 *   (`enamel`) over single-colour `work-lino`. The way down is a straight
 *   flight, 4.5 m long for the 2.6 m drop.
 * - The finishes are the kit's closest (oak foyer, white saloon and
 *   cabins).
 */

const spec = carpathia;
const b = createRoomBuilder(spec);

// --- Looks ---------------------------------------------------------------------

const OAK_CARPET: RoomLook = { finish: "oak", floor: "carpet", lamp: "sconce" };
const WHITE_CARPET: RoomLook = {
  finish: "white-panel",
  floor: "carpet",
  lamp: "sconce",
};

/** Third class: plain white enamel walls, a single-colour lino floor. */
const THIRD_LOOK: RoomLook = {
  finish: "enamel",
  floor: "work-lino",
  lamp: "caged-bulb",
};

// --- The staircase -------------------------------------------------------------

const GS_X0_BOAT = -27.0; // the house's after wall is -27.4
const GS_X0_BRIDGE = -28.0;
const GS_AFT = -23.5; // the broad flight's head
const GS_TURN = -18.0; // the half landing's after edge
const GS_FWD = -13.0; // the well's forward wall
const BOAT_HALF_Y = 3.9; // just inside the house (4.2 m a side)
const BRIDGE_HALF_Y = 6.4; // the bridge house is wider
const TOP_CEILING_M = 3.2;
const staircase = grandStaircase(b, {
  prefix: "gs",
  aftX: GS_AFT,
  turnX: GS_TURN,
  fwdX: GS_FWD,
  wellHalfY: 2.4,
  broadHalfY: 1.1,
  decks: [
    {
      deck: "Boat",
      foyer: { x0: GS_X0_BOAT, halfY: BOAT_HALF_Y },
      ceilingM: TOP_CEILING_M,
      look: { finish: "oak", floor: "carpet", lamp: "dome" },
      landingCeilingM: TOP_CEILING_M + b.half("Boat", "Bridge"),
      dressing: { sideSconceX: [-24.5, -16.0] },
    },
    {
      deck: "Bridge",
      foyer: { x0: GS_X0_BRIDGE, halfY: BRIDGE_HALF_Y },
      ceilingM: 2.4,
      look: OAK_CARPET,
      dressing: {
        sideSconceX: [-26.0, -21.5, -16.0],
        doors: { aftY: [4.6, -4.6], sideX: [-24.0, -19.0, -14.5] },
      },
    },
  ],
  roped: { deck: "Upper" },
});

// --- The dining saloon -----------------------------------------------------------

const SALOON_X0 = -43.5;
const SALOON_X1 = GS_X0_BRIDGE;
const SALOON_HALF_Y = 6.9; // the promenade's inner wall is at 7.45
const SALOON_CEILING_M = 2.4;
b.room(
  cabin("saloon", [SALOON_X0, -SALOON_HALF_Y], [SALOON_X1, SALOON_HALF_Y]),
  {
    kind: "atrium",
    deck: "Bridge",
    ceilingM: SALOON_CEILING_M,
    zone: "saloon",
    look: WHITE_CARPET,
  }
);
b.door("gs-bridge", "saloon", [SALOON_X1, 0], 3.0);

// --- The cabin corridor ------------------------------------------------------------

const CORRIDOR_Y = -4.5;
const CORRIDOR_W = 1.4;
const CABIN_DEPTH = 1.8;
const INNER_Y = CORRIDOR_Y - CORRIDOR_W / 2; // the cabins' door wall
const OUTER_Y = INNER_Y - CABIN_DEPTH; // the hull side
const CABIN_W = 3.2;
const CABINS: readonly [id: string, x0: number][] = [
  ["cabin-1", -10.0],
  ["cabin-2", -6.4],
  ["cabin-3", -2.8],
  ["cabin-4", 0.8],
  ["cabin-5", 4.4],
];
const CORRIDOR_FWD_X = 8.0;
const cabinInfo = (look: RoomLook): RoomInfo => ({
  kind: "cabin",
  deck: "Bridge",
  ceilingM: 2.3,
  zone: "cabins",
  look,
});
cabinCorridor(b, {
  id: "corridor",
  from: [GS_FWD, CORRIDOR_Y],
  to: [CORRIDOR_FWD_X, CORRIDOR_Y],
  width: CORRIDOR_W,
  info: {
    kind: "corridor",
    deck: "Bridge",
    ceilingM: 2.3,
    zone: "cabins",
    look: WHITE_CARPET,
  },
  joinFrom: "gs-bridge",
  side: "starboard",
  depthM: CABIN_DEPTH,
  doorWidth: 1.2,
  cabins: CABINS.map(([id, x0]) => ({
    id,
    x0,
    x1: x0 + CABIN_W,
    info: cabinInfo({ ...OAK_CARPET, portholes: "starboard" }),
  })),
});

// --- Third class ------------------------------------------------------------------

const T_WALL_X = 39.08; // the forward well's after wall (the bridge house front)
const T_FWD = 38.9;
const T_TOP = 37.3;
const T_TURN = 32.8;
const T_Y = 4.9;
const T_FLIGHT_W = 1.4;
const DINING_X0 = 21.0;
const DINING_Y0 = -4.0;
const DINING_Y1 = 6.0;
const THIRD_CEILING_M = 2.3;
const TOP_LANDING = "third-top";
b.room(cabin(TOP_LANDING, [T_TOP, T_Y - 0.7], [T_FWD, T_Y + 0.7]), {
  kind: "landing",
  deck: "Upper",
  ceilingM: 2.4,
  zone: "third-stairs",
  look: THIRD_LOOK,
});
b.room(
  flight(
    "third-flight",
    [T_TOP, T_Y],
    [T_TURN, T_Y],
    T_FLIGHT_W,
    b.step("Upper", "Main")
  ),
  {
    kind: "flight",
    deck: "Upper",
    ceilingM: 2.4,
    zone: "third-stairs",
    look: TREADS_LOOK,
  }
);
b.door(TOP_LANDING, "third-flight", [T_TOP, T_Y], T_FLIGHT_W);
const thirdInfo = (kind: "atrium" | "corridor" | "cabin"): RoomInfo => ({
  kind,
  deck: "Main",
  ceilingM: THIRD_CEILING_M,
  zone: "third-class",
  look: THIRD_LOOK,
});
b.room(
  cabin("third-dining", [DINING_X0, DINING_Y0], [T_TURN, DINING_Y1]),
  thirdInfo("atrium")
);
b.door("third-flight", "third-dining", [T_TURN, T_Y], T_FLIGHT_W);
const T_CORRIDOR_END = 13.8;
b.room(
  corridor("third-corridor", [DINING_X0, 0], [T_CORRIDOR_END, 0], 1.4),
  thirdInfo("corridor")
);
b.door("third-dining", "third-corridor", [DINING_X0, 0], 1.4);
const T_CABINS: readonly [id: string, x0: number, side: 1 | -1][] = [
  ["third-cabin-1", 14.4, 1],
  ["third-cabin-2", 17.4, 1],
  ["third-cabin-3", 14.4, -1],
  ["third-cabin-4", 17.4, -1],
];
const T_CABIN_W = 3.0;
const T_INNER = 0.7;
const T_OUTER = 3.0;
for (const [id, x0, side] of T_CABINS) {
  b.room(
    cabin(
      id,
      [x0, side > 0 ? T_INNER : -T_OUTER],
      [x0 + T_CABIN_W, side > 0 ? T_OUTER : -T_INNER]
    ),
    thirdInfo("cabin")
  );
  b.door("third-corridor", id, [x0 + 1.5, side * T_INNER], 1.2);
}

const rooms = b.build();
const seams = b.seams;

// --- Deck doors ---------------------------------------------------------------

/** Where the saloon's deck doors cross the promenade's inner wall (x). */
const PROMENADE_DOOR_X = -33.0;
const PROMENADE_INNER_Y = 7.48;
const links: InteriorLink[] = [
  // The deckhouse's port and starboard sides, into the staircase's entrance.
  ...houseDoors({
    prefix: "gs-door",
    area: "boat-deck",
    room: "gs-boat",
    x: -18.0,
    insideY: 3.4,
    deck: CARPATHIA_WALK,
  }),
  // The forward well's after wall, port: down to third class.
  {
    id: "third-class-door",
    kind: "door",
    from: { area: "forward-well", at: [T_WALL_X + 0.45, T_Y] },
    to: { area: TOP_LANDING, at: [T_FWD - 0.7, T_Y] },
    widthM: 1.2,
  },
  // From the covered promenade on each side into the saloon.
  ...(
    [
      ["port", 1],
      ["starboard", -1],
    ] as const
  ).map(([side, sign]): InteriorLink => ({
    id: `saloon-door-${side}`,
    kind: "door",
    from: {
      area: `promenade-${side}`,
      at: [PROMENADE_DOOR_X, sign * (PROMENADE_INNER_Y + 0.45)],
    },
    to: {
      area: "saloon",
      at: [PROMENADE_DOOR_X, sign * (SALOON_HALF_Y - 0.5)],
    },
    widthM: 1.2,
  })),
];

// --- Shut doors ---------------------------------------------------------------

const Q = Math.PI / 2;
const shutDoors: ShutDoor[] = [
  ...staircase.shutDoors,
  // The corridor's far end is a shut door (the cabins open off its side).
  {
    room: "corridor",
    at: [CORRIDOR_FWD_X, CORRIDOR_Y],
    facing: Math.PI,
    style: "white",
  },
  // Third class's corridor ends at a shut door too.
  {
    room: "third-corridor",
    at: [T_CORRIDOR_END, 0],
    facing: 0,
    style: "white",
  },
];

// --- Furniture ------------------------------------------------------------------

const cabinFurniture = ([room, x0]: readonly [string, number]): Furniture[] => {
  const x1 = x0 + CABIN_W;
  return [
    // A bunk along the hull, a washstand and a wardrobe at the ends.
    {
      room,
      piece: "bunk",
      at: [x0 + 1.15, OUTER_Y + 0.45],
      yaw: 0,
      blocks: true,
    },
    {
      room,
      piece: "washstand",
      at: [x1 - 0.55, OUTER_Y + 0.28],
      yaw: Q,
      blocks: true,
    },
    { room, piece: "porthole", at: [x0 + 1.1, OUTER_Y + 0.05], yaw: Q },
    { room, piece: "sconce", at: [x0 + 0.5, INNER_Y - 0.05], yaw: -Q },
  ];
};

/** Tables and chairs in three columns, two rows each side of the aisle. */
const saloonTables: Furniture[] = [-41.0, -37.5, -34.0].flatMap((x) =>
  [2.4, 4.6, -2.4, -4.6].flatMap((y) => tableSet("saloon", [x, y], ["w", "e"]))
);

/** Third class: long tables with a bench each side, a bunk to a cabin. */
const thirdDining: Furniture[] = [24.2, 27.6].flatMap((x) =>
  [2.4, -2.4].flatMap((y): Furniture[] => [
    {
      room: "third-dining",
      piece: "long-table",
      at: [x, y],
      yaw: 0,
      blocks: true,
    },
    {
      room: "third-dining",
      piece: "bench",
      at: [x, y - 0.62],
      yaw: 0,
      blocks: true,
    },
    {
      room: "third-dining",
      piece: "bench",
      at: [x, y + 0.62],
      yaw: 0,
      blocks: true,
    },
  ])
);
const thirdCabinFurniture = ([room, x0, side]: readonly [
  string,
  number,
  1 | -1,
]): Furniture[] => [
  {
    room,
    piece: "bunk",
    at: [x0 + 1.15, side * (T_OUTER - 0.45)],
    yaw: side > 0 ? 0 : Math.PI,
    blocks: true,
  },
  {
    room,
    piece: "washbasin",
    at: [x0 + T_CABIN_W - 0.3, side * (T_INNER + 0.9)],
    yaw: Math.PI,
    blocks: true,
  },
  { room, piece: "caged-bulb", at: [x0 + 1.5, side * 1.85], yaw: 0 },
];

const furniture: Furniture[] = [
  ...staircase.furniture,
  ...thirdDining,
  ...T_CABINS.flatMap(thirdCabinFurniture),
  { room: "third-dining", piece: "caged-bulb", at: [25.0, 0], yaw: 0 },
  { room: "third-dining", piece: "caged-bulb", at: [30.0, 0], yaw: 0 },
  { room: "third-corridor", piece: "caged-bulb", at: [17.4, 0], yaw: 0 },
  { room: TOP_LANDING, piece: "caged-bulb", at: [38.1, T_Y], yaw: 0 },
  { room: "third-flight", piece: "caged-bulb", at: [35.0, T_Y], yaw: 0 },
  // The corridor's lamps between its cabins' doors.
  ...[-8.2, -4.6, -1.0, 2.6, 6.2].map((x): Furniture => ({
    room: "corridor",
    piece: "sconce",
    at: [x, CORRIDOR_Y + CORRIDOR_W / 2 - 0.05],
    yaw: -Q,
  })),
  ...CABINS.flatMap(cabinFurniture),
  ...saloonTables,
  // A lamp on each side wall and the after wall of the saloon.
  ...[-41.0, -37.5, -30.5].flatMap((x) =>
    ([1, -1] as const).map((s): Furniture => ({
      room: "saloon",
      piece: "sconce",
      at: [x, s * (SALOON_HALF_Y - 0.05)],
      yaw: s > 0 ? -Q : Q,
    }))
  ),
];

// --- Start inside --------------------------------------------------------------

/** The camera picker's rooms, in the order the buttons show. */
const entries: RoomEntry[] = [
  // The staircase's entrance on the boat deck, at the head of the flight.
  {
    id: "main-staircase",
    label: "Main staircase",
    icon: "staircase",
    room: "gs-boat",
    at: [GS_AFT - 1, 0],
    yaw: 0,
  },
  // The dining saloon, from its forward end, looking aft down the room.
  {
    id: "dining-saloon",
    label: "Dining saloon",
    icon: "atrium",
    room: "saloon",
    at: [SALOON_X1 - 2.0, 0],
    yaw: Math.PI,
  },
  // Third class: the general room, from the stairs, looking aft.
  {
    id: "third-class",
    label: "Third class",
    icon: "atrium",
    room: "third-dining",
    at: [T_TURN - 1.0, 0.5],
    yaw: Math.PI,
  },
  // A cabin, just inside its door, the bunk ahead.
  {
    id: "cabin",
    label: "Cabin",
    icon: "bunk",
    room: "cabin-1",
    at: [CABINS[0][1] + 1.6, INNER_Y - 0.6],
    yaw: -Q,
  },
];

export const CARPATHIA_INTERIOR: InteriorMap = {
  ship: "carpathia",
  rooms,
  seams,
  links,
  shutDoors,
  furniture,
  entries,
};
