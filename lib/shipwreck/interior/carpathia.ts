import { carpathia } from "../ships/carpathia";
import { CARPATHIA_WALK } from "../walk/carpathiaDecks";
import { cabin } from "./kit";
import {
  cabinCorridor,
  createRoomBuilder,
  grandStaircase,
  houseDoors,
  tableSet,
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
 * - No third class: the emigrants' quarters were on the lower decks and are
 *   left out.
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
  // The corridor's inboard doors between the cabins' (the hull side is
  // outboard, so these are the cabins' own doors elsewhere: only its end).
  {
    room: "corridor",
    at: [CORRIDOR_FWD_X, CORRIDOR_Y],
    facing: Math.PI,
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

const furniture: Furniture[] = [
  ...staircase.furniture,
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
