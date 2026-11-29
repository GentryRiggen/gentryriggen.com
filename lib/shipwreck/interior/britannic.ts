import { britannic } from "../ships/britannic";
import type { V2 } from "../walk/types";
import { cabin, corridor } from "./kit";
import {
  cabinCorridor,
  createRoomBuilder,
  grandStaircase,
  liftPair,
  stairTower,
  ward,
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
 * The Britannic's rooms (1.20): HMHS Britannic as the hospital ship she was
 * on 21 November 1916, built on the liner templates (`liner.ts`) and judged
 * by the shared check (`validate.ts`, `__tests__/allInteriors.test.ts`);
 * her own facts are in `__tests__/britannicMap.test.ts`. Her staircase
 * house, decks and heights are the Titanic's (walk/britannicDecks.ts), her
 * hull 18 in wider. Roughly right, invented where the plans are thin.
 *
 * - **The forward Grand Staircase**, the Titanic's, in the boat deck's
 *   staircase house (x 33.2-41.6, y +-5), well x 35-41.4, y +-3. Boat ->
 *   A -> B is walked; the B -> C flight and its landing are drawn behind a
 *   rope. Doors in the house's port and starboard sides at x 35.5.
 * - **B deck**: a 1.4 m corridor aft from the B foyer on the starboard side
 *   (x 31 -> 14) with three **nurses' cabins** outboard: twin single beds
 *   head to the side, a washstand between them, a wardrobe by the door
 *   wall.
 * - **The lift**, B and E, just forward of the well, starboard (x
 *   41.4-43.4): on E deck (`lift-e`) a cross passage (`e-lobby`) runs to
 *   port into the alleyway.
 * - **The E-deck alleyway** (her "Scotland Road"): port, y 3.0-5.6, from
 *   x 70 aft to the forward bulkhead of boiler room 4 (x 19.5), the
 *   working passage the stewards and orderlies used.
 * - **The forward stair tower**: a door in the forward well's after wall
 *   (x 76.2, port) onto a C deck landing, a steep flight down aft to D,
 *   another down forward to an E landing, from which a short passage runs
 *   aft into the alleyway and a door leads into the ward.
 * - **The hospital ward**, E deck, port, forward: x 71-84, y 5.6-10.8,
 *   inside hold 3's compartment (x 70.7-86.3), under her open porthole
 *   row. Rows of single beds head to each long wall, feet to a 1.2 m aisle,
 *   the nurses' opened portholes over the port row's heads, caged bulbs.
 *
 * - **The big ward** (1.21), E deck, amidships, off the alleyway's port
 *   wall: x 37.2-54, y 5.6-10.8 inside boiler room 5's compartment
 *   (x 36.9-54.3), under the same open row (from bulkhead G forward).
 *   Two doorways from the alleyway (x 40, 52); twenty-odd beds.
 * - **The operating theatre** (1.21), across the alleyway from it: x
 *   44.5-52.5, y -1 to 3, one doorway (x 48.5), white enamel walls and a
 *   pale floor, the table under the big lamp, instrument cabinets and a
 *   basin. Red crosses on the wards' end walls and in the theatre.
 *
 * Rulings (her plans are thin):
 * - Her staircase, lift and tower stand where the Titanic's do: the sisters
 *   shared the arrangement forward of boiler room 6.
 * - The ward is a straight box: she is 5.2 m wide (the least the bed
 *   template allows) because the hull narrows toward the bow; the hull
 *   curves in beside its forward end.
 * - Fourteen beds (seven a side) once the two doorways are kept clear; the
 *   real ward held more over more decks.
 * - The nurses' cabins are on B deck where the Titanic has suites (the
 *   first-class cabins were the nurses' quarters on a hospital ship).
 * - The big ward is a straight box: her hull is parallel-sided there. It
 *   floods through her open row about 24 minutes after the mine (the
 *   forward ward, further forward, at 12), as the sim has it.
 * - The theatre is "white-tiled" as white enamel walls and a pale mosaic
 *   floor (no tile texture); it is across the alleyway, not off the ward.
 * - No organ or people (follow-ups).
 */

const spec = britannic;
const b = createRoomBuilder(spec);

/** The forward bulkhead of boiler room 4: the alleyway's after end. */
const ALLEY_AFT = spec.compartments.find((c) => c.id === "br4")!.fromX;

// --- Looks ---------------------------------------------------------------------

const OAK = { finish: "oak", floor: "lino", lamp: "sconce" } as const;
const OAK_CARPET = { finish: "oak", floor: "carpet", lamp: "sconce" } as const;
const STEEL = { finish: "steel", floor: "lino", lamp: "caged-bulb" } as const;
const ENAMEL = { finish: "enamel", floor: "lino", lamp: "caged-bulb" } as const;
/** The Boat deck entrance's ceiling, under the dome (as the Titanic's). */
const TOP_CEILING_M = 4.2;

// --- The rooms and doorways ----------------------------------------------------

// The Grand Staircase.
const GS_AFT = 35.0; // the well's after edge: the broad flights' heads
const GS_TURN = 39.0; // the half landings' after edge
const GS_FWD = 41.4; // the well's and the foyers' forward wall
const staircase = grandStaircase(b, {
  prefix: "gs",
  aftX: GS_AFT,
  turnX: GS_TURN,
  fwdX: GS_FWD,
  wellHalfY: 3.0,
  broadHalfY: 1.5,
  decks: [
    {
      deck: "Boat",
      foyer: { x0: 33.4, halfY: 4.8 },
      ceilingM: TOP_CEILING_M,
      look: { finish: "oak", floor: "lino", lamp: "dome" },
      landingCeilingM: TOP_CEILING_M + b.half("Boat", "A"),
      dressing: { sideSconceX: [36.5, 39.5] },
    },
    {
      deck: "A",
      foyer: { x0: 31.0, halfY: 7.0 },
      ceilingM: 2.8,
      look: OAK,
      landingCeilingM: 2.6,
      dressing: {
        sideSconceX: [36.0],
        fwdSconceY: 6.2,
        doors: { aftY: [4.5, -4.5], sideX: [33.5, 38.5] },
      },
    },
    {
      deck: "B",
      foyer: { x0: 31.0, halfY: 8.0 },
      ceilingM: 2.5,
      look: OAK,
      dressing: {
        sideSconceX: [36.0],
        fwdSconceY: 6.2,
        doors: { aftY: [3.5, -1.5], sideX: [33.5, 38.5] },
      },
    },
  ],
  // Drawn behind the rope: the broad flight down from B and its landing.
  roped: { deck: "C" },
});

// B deck: the corridor and the nurses' cabins; the lift car.
const B_CORRIDOR_Y = -5.3;
const CABINS: readonly [id: string, x0: number, x1: number][] = [
  ["nurses-1", 26.0, 30.8],
  ["nurses-2", 21.0, 25.8],
  ["nurses-3", 16.0, 20.8],
];
const cabinInfo = (look: RoomLook): RoomInfo => ({
  kind: "cabin",
  deck: "B",
  ceilingM: 2.4,
  zone: "b-deck",
  look,
});
cabinCorridor(b, {
  id: "b-corridor",
  from: [31.0, B_CORRIDOR_Y],
  to: [14.0, B_CORRIDOR_Y],
  width: 1.4,
  info: {
    kind: "corridor",
    deck: "B",
    ceilingM: 2.4,
    zone: "b-deck",
    look: { finish: "white-panel", floor: "carpet", lamp: "sconce" },
  },
  joinFrom: "gs-b",
  side: "starboard",
  depthM: 5.0,
  doorWidth: 1.2,
  cabins: CABINS.map(([id, x0, x1]) => ({
    id,
    x0,
    x1,
    info: cabinInfo(
      id === "nurses-2"
        ? {
            finish: "white-panel",
            floor: "carpet",
            lamp: "sconce",
            portholes: "starboard",
          }
        : { ...OAK_CARPET, portholes: "starboard" }
    ),
  })),
});

// The lift: B deck's car off the foyer, E deck's off the lobby.
const LIFT_MIN: V2 = [GS_FWD, -5.6];
const LIFT_MAX: V2 = [GS_FWD + 2, -3.6];
const LIFT_AT: V2 = [GS_FWD + 1, -4.6];
const liftLink = liftPair(b, {
  linkId: "first-class-lift",
  car: { min: LIFT_MIN, max: LIFT_MAX },
  at: LIFT_AT,
  upper: { id: "lift-b", deck: "B", zone: "gs" },
  landing: { room: "gs-b", doorAt: [GS_FWD, LIFT_AT[1]], doorWidth: 1.2 },
  lower: { id: "lift-e", deck: "E", zone: "e-deck" },
});

// E deck: the lift's cross passage and the alleyway.
const AL_Y0 = 3.0;
const AL_Y1 = 5.6;
const AL_FWD = 70.0;
b.room(
  corridor("e-lobby", [LIFT_AT[0], LIFT_MAX[1]], [LIFT_AT[0], AL_Y0], 1.4),
  { kind: "passage", deck: "E", ceilingM: 2.3, zone: "e-deck", look: STEEL }
);
b.room(
  corridor(
    "e-alleyway",
    [AL_FWD, (AL_Y0 + AL_Y1) / 2],
    [ALLEY_AFT, (AL_Y0 + AL_Y1) / 2],
    AL_Y1 - AL_Y0
  ),
  { kind: "corridor", deck: "E", ceilingM: 2.4, zone: "e-deck", look: STEEL }
);
b.door("lift-e", "e-lobby", [LIFT_AT[0], LIFT_MAX[1]], 1.4);
b.door("e-lobby", "e-alleyway", [LIFT_AT[0], AL_Y0], 1.4);

// The forward stair tower: C landing, flight, D landing, flight, E landing,
// a passage aft to the alleyway and the ward's two doors. The upper flight
// (y 4.2-5.6) goes down aft, the lower (y 2.8-4.2) back forward.
const T_FWD = 76.0; // just inside the forward well's after wall (76.2)
const T_TOP = 74.4; // the flights' forward ends
const T_TURN = 69.9; // their after ends (the D landing's forward wall)
const T_UPPER_Y = 4.9;
const T_LOWER_Y = 3.5;
stairTower(b, {
  prefix: "fwd",
  decks: ["C", "D", "E"],
  topX: T_TOP,
  turnX: T_TURN,
  fwdX: T_FWD,
  y0: 2.8,
  y1: 5.6,
  upperY: T_UPPER_Y,
  lowerY: T_LOWER_Y,
  flightWidth: 1.4,
  middleDepthM: 1.5,
  ceilingM: { landing: 2.4, upperFlight: 2.4, lowerFlight: 2.3 },
});
b.room(corridor("e-passage", [T_TOP, T_UPPER_Y], [AL_FWD, T_UPPER_Y], 1.4), {
  kind: "passage",
  deck: "E",
  ceilingM: 2.3,
  zone: "e-deck",
  look: ENAMEL,
});
b.door("fwd-stairs-e", "e-passage", [T_TOP, T_UPPER_Y], 1.4);
b.door("e-passage", "e-alleyway", [AL_FWD, T_UPPER_Y], 1.4);

// The hospital ward: along her port side inside hold 3, its two doors on
// the south wall (off the passage and off the E landing) kept clear of beds.
const WARD_X0 = 71.0;
const WARD_X1 = 84.0;
const WARD_DOORS = [72.2, 75.2] as const;
const wardPieces = ward({
  id: "ward-e",
  min: [WARD_X0, AL_Y1],
  max: [WARD_X1, 10.8],
  deck: "E",
  zone: "e-deck",
  portholes: "port",
  bedsPerSide: 9,
  gaps: WARD_DOORS.map((x) => [x - 0.8, x + 0.8] as const),
});
b.room(wardPieces.shape, wardPieces.info);
b.door("e-passage", "ward-e", [WARD_DOORS[0], AL_Y1], 1.2);
b.door("fwd-stairs-e", "ward-e", [WARD_DOORS[1], AL_Y1], 1.2);

// The big ward, amidships in boiler room 5's compartment (x 36.9-54.3),
// where her hull is parallel-sided, off the alleyway's port wall: the
// same row of open portholes (from bulkhead G forward) over its heads.
// Two doorways on the alleyway wall; that row of beds gives way to them.
const BIG_WARD_X0 = 37.2;
const BIG_WARD_X1 = 54.0;
const BIG_WARD_DOORS = [40.0, 52.0] as const;
const bigWardPieces = ward({
  id: "ward-big",
  min: [BIG_WARD_X0, AL_Y1],
  max: [BIG_WARD_X1, 10.8],
  deck: "E",
  zone: "e-deck",
  portholes: "port",
  bedsPerSide: 12,
  endMarginM: 0.7,
  gaps: BIG_WARD_DOORS.map((x) => [x - 0.8, x + 0.8, "min"] as const),
});
b.room(bigWardPieces.shape, bigWardPieces.info);
for (const x of BIG_WARD_DOORS)
  b.door("e-alleyway", "ward-big", [x, AL_Y1], 1.2);

// The operating theatre: inboard of the alleyway, across from the big ward,
// a white room (enamel walls, pale mosaic floor) in the same compartment,
// one doorway off the alleyway's starboard wall.
const THEATRE_X0 = 44.5;
const THEATRE_X1 = 52.5;
const THEATRE_Y0 = -1.0;
const THEATRE_DOOR_X = 48.5;
b.room(cabin("theatre-e", [THEATRE_X0, THEATRE_Y0], [THEATRE_X1, AL_Y0]), {
  kind: "cabin",
  deck: "E",
  ceilingM: 2.4,
  zone: "e-deck",
  look: { finish: "enamel", floor: "mosaic", lamp: "caged-bulb" },
});
b.door("e-alleyway", "theatre-e", [THEATRE_DOOR_X, AL_Y0], 1.2);

const rooms = b.build();
const seams = b.seams;

// --- Deck doors and the lift -------------------------------------------------

const GS_DOOR_X = 35.5;
const links: InteriorLink[] = [
  // The staircase house's sides (y ±5): outside 0.45 m off the face.
  {
    id: "gs-door-port",
    kind: "door",
    from: { area: "boat-deck", at: [GS_DOOR_X, 5.45] },
    to: { area: "gs-boat", at: [GS_DOOR_X, 4.2] },
    widthM: 1.2,
  },
  {
    id: "gs-door-starboard",
    kind: "door",
    from: { area: "boat-deck", at: [GS_DOOR_X, -5.45] },
    to: { area: "gs-boat", at: [GS_DOOR_X, -4.2] },
    widthM: 1.2,
  },
  // The forward well's after wall (x 76.2), port.
  {
    id: "forward-stair-door",
    kind: "door",
    from: { area: "forward-well", at: [76.65, T_UPPER_Y] },
    to: { area: "fwd-stairs-c", at: [75.6, T_UPPER_Y] },
    widthM: 1.2,
  },
  liftLink,
];

// --- Shut doors ---------------------------------------------------------------

const PORT_FACING = -Math.PI / 2; // a door on a port wall faces starboard
const STBD_FACING = Math.PI / 2;
const shutDoors: ShutDoor[] = [];
// The alleyway: steel doors both sides every 4 m, clear of the lobby.
for (let x = 66; x >= ALLEY_AFT + 2; x -= 4) {
  if (Math.abs(x - LIFT_AT[0]) < 1.6) continue;
  shutDoors.push(
    {
      room: "e-alleyway",
      at: [x, AL_Y1],
      facing: PORT_FACING,
      style: "steel",
    },
    {
      room: "e-alleyway",
      at: [x, AL_Y0],
      facing: STBD_FACING,
      style: "steel",
    }
  );
}
// The B deck corridor: inboard every 4 m, and its after end.
for (const x of [29, 25, 21, 17])
  shutDoors.push({
    room: "b-corridor",
    at: [x, B_CORRIDOR_Y + 0.7],
    facing: PORT_FACING,
    style: "white",
  });
shutDoors.push({
  room: "b-corridor",
  at: [14.0, B_CORRIDOR_Y],
  facing: 0,
  style: "white",
});
// Each nurses' cabin's door through to the next room (aft wall).
for (const [room, x0] of CABINS)
  shutDoors.push({
    room,
    at: [x0, -7.0],
    facing: 0,
    style: room === "nurses-2" ? "white" : "oak",
  });
// The ward's after end: a door through to the stores aft.
shutDoors.push({
  room: "ward-e",
  at: [WARD_X0, 8.2],
  facing: 0,
  style: "white",
});
// The staircase foyers' after and side walls.
shutDoors.push(...staircase.shutDoors);

// --- Furniture ------------------------------------------------------------------

const Q = Math.PI / 2;
const furniture: Furniture[] = [
  // The Grand Staircase: newels, lamps, dome, clock, rope, sconces.
  ...staircase.furniture,
  // The B deck corridor's lamps, between the shut doors.
  ...[27, 23, 19, 15].map((x): Furniture => ({
    room: "b-corridor",
    piece: "sconce",
    at: [x, B_CORRIDOR_Y + 0.65],
    yaw: -Q,
  })),
  // Each nurses' cabin: twin single beds head to the side, a washstand
  // between them, a wardrobe by the aft wall (clear of the door).
  ...CABINS.flatMap(([room, x0, x1]): Furniture[] => [
    {
      room,
      piece: "single-bed",
      at: [x0 + 0.475, -10.0],
      yaw: Q,
      blocks: true,
    },
    {
      room,
      piece: "single-bed",
      at: [x1 - 0.475, -10.0],
      yaw: Q,
      blocks: true,
    },
    {
      room,
      piece: "washstand",
      at: [(x0 + x1) / 2, -10.75],
      yaw: Q,
      blocks: true,
    },
    {
      room,
      piece: "wardrobe",
      at: [x0 + 0.3, -8.3],
      yaw: 0,
      blocks: true,
    },
    { room, piece: "porthole", at: [x0 + 1.2, -10.95], yaw: Q },
    { room, piece: "porthole", at: [x1 - 1.2, -10.95], yaw: Q },
    // Beside the door (not in it), and over the middle of the outboard wall.
    { room, piece: "sconce", at: [x0 + 0.9, -6.05], yaw: -Q },
    { room, piece: "sconce", at: [(x0 + x1) / 2, -10.95], yaw: Q },
  ]),
  // The ward (beds, portholes and bulbs from the template).
  ...wardPieces.furniture,
  ...bigWardPieces.furniture,
  // The theatre: the table under the big lamp, instrument cabinets and a
  // washbasin along the far wall, a red cross on the forward wall.
  {
    room: "theatre-e",
    piece: "operating-table",
    at: [THEATRE_DOOR_X, 1.0],
    yaw: Q,
    blocks: true,
  },
  {
    room: "theatre-e",
    piece: "operating-lamp",
    at: [THEATRE_DOOR_X, 1.0],
    yaw: 0,
  },
  ...[45.5, 46.7].map((x): Furniture => ({
    room: "theatre-e",
    piece: "instrument-cabinet",
    at: [x, THEATRE_Y0 + 0.225],
    yaw: Q,
    blocks: true,
  })),
  {
    room: "theatre-e",
    piece: "washbasin",
    at: [51.0, THEATRE_Y0 + 0.225],
    yaw: Q,
    blocks: true,
  },
  ...[45.6, 51.4].map((x): Furniture => ({
    room: "theatre-e",
    piece: "caged-bulb",
    at: [x, 1.8],
    yaw: 0,
  })),
  {
    room: "theatre-e",
    piece: "red-cross",
    at: [THEATRE_X1, 1.0],
    yaw: Math.PI,
  },
  // Red crosses on the wards' end walls, as on a hospital ship.
  { room: "ward-big", piece: "red-cross", at: [BIG_WARD_X0, 8.2], yaw: 0 },
  {
    room: "ward-big",
    piece: "red-cross",
    at: [BIG_WARD_X1, 8.2],
    yaw: Math.PI,
  },
  { room: "ward-e", piece: "red-cross", at: [WARD_X1, 8.2], yaw: Math.PI },
  // Working lamps.
  ...(["fwd-stairs-c", "fwd-stairs-d", "fwd-stairs-e"] as const).map(
    (room): Furniture => {
      const s = b.shape(room).outline;
      const xs = s.map((p) => p[0]);
      return {
        room,
        piece: "caged-bulb",
        at: [(Math.min(...xs) + Math.max(...xs)) / 2, 4.2],
        yaw: 0,
      };
    }
  ),
  { room: "e-lobby", piece: "caged-bulb", at: [LIFT_AT[0], 0], yaw: 0 },
  // The alleyway: a caged bulb every 8 m; along the port wall, high up,
  // runs of pipes; fire buckets on the starboard wall and hose reels on the
  // port wall, between the doors.
  ...Array.from({ length: 6 }, (_, i): Furniture => ({
    room: "e-alleyway",
    piece: "caged-bulb",
    at: [66 - i * 8, 4.3],
    yaw: 0,
  })),
  ...Array.from({ length: 6 }, (_, i) => AL_FWD - 4 - i * 8)
    .filter((x) => x - 4 >= ALLEY_AFT)
    .map((x): Furniture => ({
      room: "e-alleyway",
      piece: "pipes",
      at: [x, AL_Y1 - 0.05],
      yaw: -Q,
    })),
  ...[60, 52, 36, 28].map((x): Furniture => ({
    room: "e-alleyway",
    piece: "fire-buckets",
    at: [x, AL_Y0 + 0.05],
    yaw: Q,
  })),
  ...[48, 24].map((x): Furniture => ({
    room: "e-alleyway",
    piece: "hose-reel",
    at: [x, AL_Y1 - 0.05],
    yaw: -Q,
  })),
];

// --- Start inside --------------------------------------------------------------

/** The camera picker's rooms, in the order the buttons show. */
const entries: RoomEntry[] = [
  // The Boat deck entrance under the dome, at the head of the broad
  // flight, looking down it.
  {
    id: "grand-staircase",
    label: "Grand Staircase",
    icon: "staircase",
    room: "gs-boat",
    at: [GS_AFT - 1, 0],
    yaw: 0,
  },
  // A nurses' cabin, just inside its door, the beds and portholes ahead.
  {
    id: "nurses-cabin",
    label: "Nurses' cabin",
    icon: "bunk",
    room: "nurses-1",
    at: [28.4, -7.0],
    yaw: -1.4,
  },
  // The ward's aft end (dry at the start of the day), looking forward down
  // the rows of beds.
  {
    id: "hospital-ward",
    label: "Hospital ward",
    icon: "bed",
    room: "ward-e",
    at: [WARD_X0 + 1.0, (AL_Y1 + 10.8) / 2],
    yaw: 0,
  },
  // The operating theatre, just inside its door, the table and lamp ahead.
  {
    id: "operating-theatre",
    label: "Operating theatre",
    icon: "bed",
    room: "theatre-e",
    at: [THEATRE_DOOR_X, AL_Y0 - 0.8],
    yaw: -Q,
  },
];

export const BRITANNIC_INTERIOR: InteriorMap = {
  ship: "britannic",
  rooms,
  seams,
  links,
  shutDoors,
  furniture,
  entries,
};
