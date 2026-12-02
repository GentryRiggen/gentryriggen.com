import { lusitania } from "../ships/lusitania";
import { LUSITANIA_WALK } from "../walk/lusitaniaDecks";
import { cabin } from "./kit";
import {
  cabinCorridor,
  createRoomBuilder,
  domedSaloon,
  grandStaircase,
  houseDoors,
  liftPair,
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
 * The Lusitania's rooms (1.22): Cunard's first class on 7 May 1915, built
 * on the liner templates (`liner.ts`) and judged by the shared check
 * (`validate.ts`, `__tests__/allInteriors.test.ts`); her own facts are in
 * `__tests__/lusitaniaMap.test.ts`. Roughly right, invented where the
 * plans are thin.
 *
 * - **The first class Grand Staircase**, amidships forward in the boat
 *   deck house (x 30-52, the house is 9-9.7 m a side there). Her flights
 *   wrapped round two lifts in the well: the well (x 36-47.5, y +-3.4) has
 *   the lift core in its forward 2.4 m (`grandStaircase`'s `core`), the
 *   landings stop short of it, a lobby on each deck forward of it has the
 *   lifts' doors. Boat -> B -> C is walked; the C -> D flight and its
 *   landing are drawn behind a rope. Deck doors in the house's port and
 *   starboard sides (x 38).
 * - **The lifts**: two, port and starboard, each a car on the Boat deck
 *   and one on D deck (the Titanic's kind: oak, carpet, a link). The B
 *   and C lobbies show their gates shut.
 * - **A first class corridor** on B deck, aft from the foyer on the
 *   starboard side (y -6), with four **cabins** outboard: a double bed
 *   head to the side, a washstand, a wardrobe and a sofa.
 * - **The first class dining saloon**, forward of the staircase: D deck
 *   (x 51.5-71) with an open gallery on C deck round a central well under
 *   a dome, white and gold. A D deck lobby (the lifts' foot) opens into
 *   its after end, the C lobby into the gallery; a stair runs from the
 *   gallery to the floor. Tables and chairs.
 *
 * Rulings (her plans are thin):
 * - The staircase and its lifts stand where the first class entrance was
 *   (amidships forward, under the boat deck house); the saloon is forward
 *   of it, as on her plan (the first class dining saloon was forward on
 *   the Upper deck, the staircase abaft it).
 * - Her stair went on down to E; here it is walked to C (the saloon's
 *   gallery deck) and roped below, as the other liners'.
 * - The lifts run Boat to D, two cars each, and have no cars at B and C
 *   (static cars, one link a lift): the gates there are painted shut.
 * - Her decks are lettered as the plan has them (Boat, B, C, D): the
 *   dome is a white and gold one, the finishes the kit's closest (white
 *   panelling and carpet; no gilt or plaster Louis XVI).
 * - The saloon is a 19.5 by 17.6 m box with a well 6.4 by 6 m (the dome's size); the real
 *   one held 323 and was a little larger.
 * - Cabins are plain boxes with the pieces the kit has; the real suites
 *   had brass beds and a private bath in some.
 */

const spec = lusitania;
const b = createRoomBuilder(spec);

// --- Looks ---------------------------------------------------------------------

const OAK_CARPET: RoomLook = { finish: "oak", floor: "carpet", lamp: "sconce" };
const WHITE_CARPET: RoomLook = {
  finish: "white-panel",
  floor: "carpet",
  lamp: "sconce",
};
const WHITE_DOME: RoomLook = {
  finish: "white-panel",
  floor: "carpet",
  lamp: "dome",
};
/** The Boat deck entrance's ceiling, under the dome (as the Titanic's). */
const TOP_CEILING_M = 4.2;

// --- The Grand Staircase and its lift core --------------------------------------

const GS_AFT = 36.0; // the well's after edge: the broad flights' heads
const GS_TURN = 41.5; // the half landings' after edge
const GS_FWD = 47.5; // the well's forward wall: the lifts' doors face it
const CORE_DEPTH = 2.4;
const LOBBY_DEPTH = 4.0;
const FOYER_HALF_Y = 8.8; // just inside the house (9.1-9.6 m a side)
const staircase = grandStaircase(b, {
  prefix: "gs",
  aftX: GS_AFT,
  turnX: GS_TURN,
  fwdX: GS_FWD,
  wellHalfY: 3.4,
  broadHalfY: 1.6,
  core: { depthM: CORE_DEPTH, lobbyM: LOBBY_DEPTH },
  decks: [
    {
      deck: "Boat",
      foyer: { x0: 30.4, halfY: FOYER_HALF_Y },
      ceilingM: TOP_CEILING_M,
      look: { finish: "oak", floor: "carpet", lamp: "dome" },
      landingCeilingM: TOP_CEILING_M + b.half("Boat", "B"),
      dressing: { sideSconceX: [38.5, 44.5] },
    },
    {
      deck: "B",
      foyer: { x0: 28.4, halfY: FOYER_HALF_Y },
      ceilingM: 2.6,
      look: OAK_CARPET,
      dressing: {
        sideSconceX: [33.5, 41.5],
        doors: { aftY: [6.0, 2.5, -2.5], sideX: [31.0, 38.0, 45.0] },
      },
    },
    {
      deck: "C",
      foyer: { x0: 29.0, halfY: FOYER_HALF_Y },
      ceilingM: 2.5,
      look: OAK_CARPET,
      dressing: {
        sideSconceX: [33.5, 41.5],
        doors: { aftY: [5.5, 0, -5.5], sideX: [31.0, 38.0, 45.0] },
      },
    },
  ],
  // Drawn behind the rope: the broad flight down from C and its landing.
  roped: { deck: "D" },
});

// The lifts: a car in the core on the Boat deck and one on D, each opening
// forward onto its deck's lobby.
const CAR_X0 = GS_FWD - 2.0;
const LIFT_Y = 1.6;
const WELL_HALF_Y = 3.0;
const D_LOBBY_HALF_Y = WELL_HALF_Y;
b.room(
  cabin(
    "d-lobby",
    [GS_FWD, -D_LOBBY_HALF_Y],
    [GS_FWD + LOBBY_DEPTH, D_LOBBY_HALF_Y]
  ),
  { kind: "foyer", deck: "D", ceilingM: 2.4, zone: "gs", look: OAK_CARPET }
);
const liftLinks = (
  [
    ["port", 1],
    ["starboard", -1],
  ] as const
).map(([side, sign]): InteriorLink => {
  const y = sign * LIFT_Y;
  const link = liftPair(b, {
    linkId: `first-class-lift-${side}`,
    car: {
      min: [CAR_X0, y - 1.0],
      max: [GS_FWD, y + 1.0],
    },
    at: [GS_FWD - 1.0, y],
    upper: { id: `lift-${side}-boat`, deck: "Boat", zone: "gs" },
    landing: { room: "gs-lobby-boat", doorAt: [GS_FWD, y], doorWidth: 1.2 },
    lower: { id: `lift-${side}-d`, deck: "D", zone: "gs" },
  });
  b.door("d-lobby", `lift-${side}-d`, [GS_FWD, y], 1.2);
  return link;
});

// --- B deck: the first class corridor and its cabins ------------------------------

const CORRIDOR_Y = -6.0;
const CORRIDOR_W = 1.6;
const CABIN_DEPTH = 4.6;
const INNER_Y = CORRIDOR_Y - CORRIDOR_W / 2; // the cabins' door wall
const OUTER_Y = INNER_Y - CABIN_DEPTH; // the hull side
const CABIN_W = 4.4;
const CABINS: readonly [id: string, x0: number][] = [
  ["cabin-1", 23.6],
  ["cabin-2", 19.0],
  ["cabin-3", 14.4],
  ["cabin-4", 9.8],
];
const CORRIDOR_AFT_X = 9.8;
const cabinInfo = (look: RoomLook): RoomInfo => ({
  kind: "cabin",
  deck: "B",
  ceilingM: 2.4,
  zone: "b-deck",
  look,
});
cabinCorridor(b, {
  id: "b-corridor",
  from: [28.4, CORRIDOR_Y],
  to: [CORRIDOR_AFT_X, CORRIDOR_Y],
  width: CORRIDOR_W,
  info: {
    kind: "corridor",
    deck: "B",
    ceilingM: 2.4,
    zone: "b-deck",
    look: WHITE_CARPET,
  },
  joinFrom: "gs-b",
  side: "starboard",
  depthM: CABIN_DEPTH,
  doorWidth: 1.2,
  cabins: CABINS.map(([id, x0], i) => ({
    id,
    x0,
    x1: x0 + CABIN_W,
    info: cabinInfo({
      ...(i % 2 === 0 ? OAK_CARPET : WHITE_CARPET),
      portholes: "starboard",
    }),
  })),
});

// --- The first class dining saloon -------------------------------------------------

const SALOON_X0 = GS_FWD + LOBBY_DEPTH; // 51.5
const SALOON_X1 = 71.0;
// The well is the dome's size (6.4 by 6.0 m: the kit's `dome` piece), so
// the dome shows and the well needs no ceiling of its own.
const WELL = { x0: 58.3, x1: 64.7, halfY: WELL_HALF_Y } as const;
const saloon = domedSaloon(b, {
  prefix: "saloon",
  zone: "saloon",
  floorDeck: "D",
  galleryDeck: "C",
  x0: SALOON_X0,
  x1: SALOON_X1,
  halfY: FOYER_HALF_Y,
  well: WELL,
  stair: { widthM: 1.4, lengthM: 5.0 },
  ceilingM: 3.2,
  floorLook: WHITE_CARPET,
  galleryLook: WHITE_CARPET,
  wellLook: WHITE_DOME,
});
// The C lobby opens along the gallery's whole after end; the D lobby onto
// the floor's after strip.
b.door("gs-lobby-c", "saloon-gallery-aft", [SALOON_X0, 0], 2 * WELL.halfY);
for (const side of [1, -1])
  b.door(
    "gs-lobby-c",
    side > 0 ? "saloon-gallery-port" : "saloon-gallery-starboard",
    [SALOON_X0, (side * (WELL.halfY + FOYER_HALF_Y)) / 2],
    FOYER_HALF_Y - WELL.halfY
  );
b.door("d-lobby", "saloon-floor-aft", [SALOON_X0, 0], 2 * D_LOBBY_HALF_Y);

const rooms = b.build();
const seams = b.seams;

// --- Deck doors ---------------------------------------------------------------

const links: InteriorLink[] = [
  // The house's port and starboard sides, into the entrance on the Boat deck.
  ...houseDoors({
    prefix: "gs-door",
    area: "boat-deck",
    room: "gs-boat",
    x: 38.0,
    insideY: 8.1,
    deck: LUSITANIA_WALK,
  }),
  ...liftLinks,
];

// --- Shut doors ---------------------------------------------------------------

const PORT_FACING = -Math.PI / 2; // a door on a port wall faces starboard
const shutDoors: ShutDoor[] = [
  ...staircase.shutDoors,
  // The lifts' gates on the B and C lobbies (their cars stop on Boat and D).
  ...(["gs-lobby-b", "gs-lobby-c"] as const).flatMap((room) =>
    [LIFT_Y, -LIFT_Y].map((y): ShutDoor => ({
      room,
      at: [GS_FWD, y],
      facing: 0,
      style: "oak",
    }))
  ),
  // The corridor's inboard doors every 4.6 m, and its after end.
  ...[26.0, 21.4, 16.8, 12.2].map((x): ShutDoor => ({
    room: "b-corridor",
    at: [x, CORRIDOR_Y + CORRIDOR_W / 2],
    facing: PORT_FACING,
    style: "white",
  })),
  {
    room: "b-corridor",
    at: [CORRIDOR_AFT_X, CORRIDOR_Y],
    facing: 0,
    style: "white",
  },
];

// --- Furniture ------------------------------------------------------------------

const Q = Math.PI / 2;
const cabinFurniture = ([room, x0]: readonly [string, number]): Furniture[] => {
  const x1 = x0 + CABIN_W;
  return [
    // The double bed head to the hull, a washstand and a wardrobe, a sofa
    // along the forward wall, all clear of the door's path.
    { room, piece: "bed", at: [x0 + 1.5, OUTER_Y + 1.0], yaw: Q, blocks: true },
    {
      room,
      piece: "washstand",
      at: [x0 + 3.3, OUTER_Y + 0.25],
      yaw: Q,
      blocks: true,
    },
    {
      room,
      piece: "wardrobe",
      at: [x0 + 0.3, OUTER_Y + 2.3],
      yaw: 0,
      blocks: true,
    },
    {
      room,
      piece: "sofa",
      at: [x1 - 0.4, OUTER_Y + 2.5],
      yaw: 0,
      blocks: true,
    },
    { room, piece: "porthole", at: [x0 + 1.2, OUTER_Y + 0.05], yaw: Q },
    { room, piece: "porthole", at: [x1 - 1.2, OUTER_Y + 0.05], yaw: Q },
    { room, piece: "sconce", at: [x0 + 0.9, INNER_Y - 0.05], yaw: -Q },
    { room, piece: "sconce", at: [x0 + 2.2, OUTER_Y + 0.05], yaw: Q },
  ];
};

/** Tables and chairs down the saloon's two sides, on both storeys. */
const sideTables = (level: "floor" | "gallery", xs: number[]): Furniture[] =>
  (["port", "starboard"] as const).flatMap((side) =>
    xs.flatMap((x) =>
      tableSet(
        `saloon-${level}-${side}`,
        [x, ((side === "port" ? 1 : -1) * (WELL.halfY + FOYER_HALF_Y)) / 2],
        ["w", "e"]
      )
    )
  );

const furniture: Furniture[] = [
  ...staircase.furniture,
  // The corridor's lamps between its doors.
  ...[28.0, 23.7, 19.1, 14.5, 10.5].map((x): Furniture => ({
    room: "b-corridor",
    piece: "sconce",
    at: [x, CORRIDOR_Y + CORRIDOR_W / 2 - 0.05],
    yaw: -Q,
  })),
  ...CABINS.flatMap(cabinFurniture),
  // The lifts' lobby on D, a lamp each side of the doors.
  { room: "d-lobby", piece: "sconce", at: [GS_FWD + 0.05, 0], yaw: 0 },
  // The saloon: the dome over the well, tables down both sides of the floor
  // and of the gallery, a lamp on each outer wall.
  ...saloon.furniture,
  ...sideTables("floor", [54.5, 58.5, 62.5, 66.5, 69.5]),
  ...sideTables("gallery", [54.5, 59.5, 64.5, 69.0]),
  ...(["floor", "gallery"] as const).flatMap((level) =>
    [54.5, 60, 66].flatMap((x) =>
      ([1, -1] as const).map((s): Furniture => ({
        room: `saloon-${level}-${s > 0 ? "port" : "starboard"}`,
        piece: "sconce",
        at: [x + 2, s * (FOYER_HALF_Y - 0.05)],
        yaw: s > 0 ? -Q : Q,
      }))
    )
  ),
];

// --- Start inside --------------------------------------------------------------

/** The camera picker's rooms, in the order the buttons show. */
const entries: RoomEntry[] = [
  // The Boat deck entrance under the dome, at the head of the broad flight.
  {
    id: "grand-staircase",
    label: "Grand Staircase",
    icon: "staircase",
    room: "gs-boat",
    at: [GS_AFT - 1, 0],
    yaw: 0,
  },
  // The dining saloon's gallery, looking forward over the well to the dome.
  {
    id: "dining-saloon",
    label: "Dining saloon",
    icon: "atrium",
    room: "saloon-gallery-aft",
    at: [SALOON_X0 + 1.5, 0],
    yaw: 0,
  },
  // A first class cabin, just inside its door, the bed ahead.
  {
    id: "first-class-cabin",
    label: "First class cabin",
    icon: "bed",
    room: "cabin-1",
    at: [CABINS[0][1] + 2.2, INNER_Y - 1.0],
    yaw: -Q,
  },
];

export const LUSITANIA_INTERIOR: InteriorMap = {
  ship: "lusitania",
  rooms,
  seams,
  links,
  shutDoors,
  furniture,
  entries,
  ceilingCaps: staircase.ceilingCaps,
};
