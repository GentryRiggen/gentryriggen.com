import { fitzgerald } from "../ships/fitzgerald";
import { FITZGERALD_WALK } from "../walk/fitzgeraldDecks";
import { cabin, corridor, flight } from "./kit";
import {
  TREADS_LOOK,
  createRoomBuilder,
  houseDoors,
  tableSet,
  windowRow,
  type RoomInfo,
} from "./liner";
import type {
  Furniture,
  InteriorLink,
  InteriorMap,
  RoomEntry,
  RoomLook,
} from "./types";

/**
 * The Edmund Fitzgerald's rooms (1.24): a working laker's, plain steel and
 * painted panels, built on the room kit (`kit.ts`, `liner.ts`) and judged
 * by the shared check (`validate.ts`, `allInteriors.test.ts`); her own
 * facts are in `__tests__/fitzgeraldMap.test.ts`.
 *
 * - **The forward house** (the texas house on the forecastle): a hall across
 *   the house behind a deck door each side, a crew cabin each side of the
 *   stairs, and one steep flight up to the pilothouse.
 * - **The pilothouse**, on the texas deck: the chart table, the wheel and
 *   the compass stand forward, her windows (`window` pieces) across the front
 *   and down both sides.
 * - **The aft house** (the after house over the engine room, on the spar
 *   deck): the crew's mess (four tables) and the galley behind it, through
 *   a door from the spar deck in the house's front.
 *
 * Rulings (her plans are thin; no web research):
 * - The hall is 1.6 m wide and the flight 1.2 m: a lake freighter's
 *   accommodation was tight, and the kit's doorways are at least 1.1 m.
 * - The flight climbs 3.3 m (forecastle to pilothouse deck) in 4.6 m, steep
 *   but a ship's ladder was steeper; it passes the texas roof as the kit
 *   draws it.
 * - Her crew was 29: the mess seats sixteen; her real cabins were singles
 *   and doubles on the texas deck and the after house. Here two bunk cabins
 *   stand forward.
 * - The wheel is a pedestal and a small spoked wheel (`ships-wheel`), the
 *   console two tables. The galley's range and counters are plain tables and
 *   a washbasin.
 * - Her finish (1.26) is `paint` walls and `work-lino` floors (single
 *   colour): the older `steel` and `lino` looks belong to the Titanic and
 *   the Britannic, so these are new names. Her tables are `plain-table`s.
 * - The engine room's top (a grated walkway) is left out: a room with a
 *   floor four decks down needs the kit's `water` rules for a pit.
 */

const spec = fitzgerald;
const b = createRoomBuilder(spec);
const Q = Math.PI / 2;

// --- Looks ---------------------------------------------------------------------

/** Painted steel and plain lino throughout: a working ship's finish. */
const STEEL_LOOK: RoomLook = {
  finish: "paint",
  floor: "work-lino",
  lamp: "caged-bulb",
};
const HOUSE_LOOK = STEEL_LOOK;

// --- The forward house -----------------------------------------------------------

const HALL_X0 = 90.8;
const HALL_X1 = 92.4;
const HALL_HALF_Y = 3.4;
const FLIGHT_TOP_X = 97.0;
const FLIGHT_W = 1.2;
const CABIN_X1 = 96.6;
/**
 * The bulkhead between a cabin and the flight (m): their walls stand this
 * far apart, so no tread or trim of the flight shows through a cabin's.
 */
const STAIR_WALL_M = 0.15;
const CABIN_IN_Y = FLIGHT_W / 2 + STAIR_WALL_M;
const HOUSE_CEILING_M = 2.4;

const hallInfo: RoomInfo = {
  kind: "corridor",
  deck: "Forecastle",
  ceilingM: HOUSE_CEILING_M,
  zone: "fwd-house",
  look: STEEL_LOOK,
};
b.room(
  corridor(
    "fh-hall",
    [(HALL_X0 + HALL_X1) / 2, -HALL_HALF_Y],
    [(HALL_X0 + HALL_X1) / 2, HALL_HALF_Y],
    HALL_X1 - HALL_X0
  ),
  hallInfo
);

const cabinInfo = (side: "port" | "starboard"): RoomInfo => ({
  kind: "cabin",
  deck: "Forecastle",
  ceilingM: HOUSE_CEILING_M,
  // Their own zone, so the flight between them is walled off from them
  // (in the house's zone their shared edges were open balustrades, drawn
  // twice on one line: the cabins stood open and the rails flickered).
  zone: "fwd-cabins",
  look: { ...HOUSE_LOOK, portholes: side },
});
b.room(
  cabin("fh-cabin-p", [HALL_X1, CABIN_IN_Y], [CABIN_X1, HALL_HALF_Y]),
  cabinInfo("port")
);
b.room(
  cabin("fh-cabin-s", [HALL_X1, -HALL_HALF_Y], [CABIN_X1, -CABIN_IN_Y]),
  cabinInfo("starboard")
);
b.door("fh-hall", "fh-cabin-p", [HALL_X1, 2.0], 1.2);
b.door("fh-hall", "fh-cabin-s", [HALL_X1, -2.0], 1.2);

// The flight up to the pilothouse: its top is its floor's high end.
b.room(
  flight(
    "fh-stairs",
    [FLIGHT_TOP_X, 0],
    [HALL_X1, 0],
    FLIGHT_W,
    b.step("Pilothouse", "Forecastle")
  ),
  {
    kind: "flight",
    deck: "Pilothouse",
    ceilingM: 2.4,
    zone: "fwd-house",
    look: TREADS_LOOK,
  }
);
b.door("fh-hall", "fh-stairs", [HALL_X1, 0], FLIGHT_W);

// --- The pilothouse ----------------------------------------------------------------

const PH_X1 = 101.4;
const PH_HALF_Y = 4.4;
b.room(cabin("pilothouse", [FLIGHT_TOP_X, -PH_HALF_Y], [PH_X1, PH_HALF_Y]), {
  kind: "cabin",
  deck: "Pilothouse",
  ceilingM: 2.5,
  zone: "pilothouse",
  look: STEEL_LOOK,
});
b.door("fh-stairs", "pilothouse", [FLIGHT_TOP_X, 0], FLIGHT_W);

// --- The aft house: the mess and the galley ---------------------------------------------

const MESS_X0 = -83.0;
const MESS_X1 = -69.6;
const GALLEY_X0 = -91.0;
const AFT_HALF_Y = 5.2;
b.room(cabin("mess", [MESS_X0, -AFT_HALF_Y], [MESS_X1, AFT_HALF_Y]), {
  kind: "atrium",
  deck: "Spar",
  ceilingM: HOUSE_CEILING_M,
  zone: "aft-house",
  look: HOUSE_LOOK,
});
b.room(cabin("galley", [GALLEY_X0, -AFT_HALF_Y], [MESS_X0, AFT_HALF_Y]), {
  kind: "cabin",
  deck: "Spar",
  ceilingM: HOUSE_CEILING_M,
  zone: "aft-house",
  look: STEEL_LOOK,
});
b.door("mess", "galley", [MESS_X0, 0], 1.4);

const rooms = b.build();
const seams = b.seams;

// --- Deck doors ------------------------------------------------------------------------

const links: InteriorLink[] = [
  // The texas house's sides into its hall.
  ...houseDoors({
    prefix: "fh-door",
    area: "forecastle",
    room: "fh-hall",
    x: (HALL_X0 + HALL_X1) / 2,
    insideY: 3.0,
    deck: FITZGERALD_WALK,
  }),
  // The after house's front, from the spar deck between it and No. 21 hatch.
  {
    id: "mess-door",
    kind: "door",
    from: { area: "spar-deck", at: [-68.5, 0] },
    to: { area: "mess", at: [-71.2, 0] },
    widthM: 1.2,
  },
];

// --- Furniture ------------------------------------------------------------------------

/** A crew cabin: a bunk along the hull, a wardrobe (its doors aft, its
 * back to the forward wall), a porthole and a lamp. */
const cabinFurniture = (room: string, s: 1 | -1): Furniture[] => [
  { room, piece: "bunk", at: [95.3, s * 3.0], yaw: 0, blocks: true },
  {
    room,
    piece: "wardrobe",
    at: [96.25, s * 1.35],
    yaw: Math.PI,
    blocks: true,
  },
  {
    room,
    piece: "porthole",
    at: [94.9, s * (HALL_HALF_Y - 0.05)],
    yaw: -s * Q,
  },
  {
    room,
    piece: "caged-bulb",
    at: [93.4, s * (HALL_HALF_Y - 0.05)],
    yaw: -s * Q,
  },
];

const furniture: Furniture[] = [
  { room: "fh-hall", piece: "caged-bulb", at: [91.0, 0], yaw: 0 },
  { room: "fh-hall", piece: "fire-buckets", at: [HALL_X0 + 0.05, 2.8], yaw: 0 },
  ...cabinFurniture("fh-cabin-p", 1),
  ...cabinFurniture("fh-cabin-s", -1),
  // The pilothouse: the console (two tables) and the wheel (a post) forward,
  // the helmsman's chair behind it, her compass and clock on the walls.
  {
    room: "pilothouse",
    piece: "plain-table",
    at: [100.6, 2.4],
    yaw: 0,
    blocks: true,
  },
  {
    room: "pilothouse",
    piece: "plain-table",
    at: [100.6, -2.4],
    yaw: 0,
    blocks: true,
  },
  {
    room: "pilothouse",
    piece: "ships-wheel",
    at: [100.4, 0],
    yaw: 0,
    blocks: true,
  },
  // Her windows: seven across the forward wall, three down each side.
  ...windowRow("pilothouse", [PH_X1 - 0.05, -3.6], [0, 1], 1.2, 7, Math.PI),
  ...windowRow("pilothouse", [98.0, PH_HALF_Y - 0.05], [1, 0], 1.4, 3, -Q),
  ...windowRow("pilothouse", [98.0, -(PH_HALF_Y - 0.05)], [1, 0], 1.4, 3, Q),
  { room: "pilothouse", piece: "chair", at: [99.3, 0], yaw: Math.PI },
  {
    room: "pilothouse",
    piece: "clock-panel",
    at: [FLIGHT_TOP_X + 0.05, 3.2],
    yaw: 0,
  },
  { room: "pilothouse", piece: "caged-bulb", at: [99.2, 4.35], yaw: -Q },
  { room: "pilothouse", piece: "caged-bulb", at: [99.2, -4.35], yaw: Q },
  // The mess: four tables, two chairs each, a lamp on each side wall.
  ...[-79.0, -75.0].flatMap((x) =>
    [2.8, -2.8].flatMap((y) =>
      tableSet("mess", [x, y], ["w", "e"], { plain: true })
    )
  ),
  ...[-80.0, -74.0].flatMap((x) =>
    ([1, -1] as const).map((s): Furniture => ({
      room: "mess",
      piece: "caged-bulb",
      at: [x, s * (AFT_HALF_Y - 0.05)],
      yaw: -s * Q,
    }))
  ),
  // The galley: a range and a counter on each side (tables), a sink.
  {
    room: "galley",
    piece: "plain-table",
    at: [-88.5, 3.6],
    yaw: 0,
    blocks: true,
  },
  {
    room: "galley",
    piece: "plain-table",
    at: [-88.5, -3.6],
    yaw: 0,
    blocks: true,
  },
  {
    room: "galley",
    piece: "washbasin",
    at: [-86.0, AFT_HALF_Y - 0.4],
    yaw: -Q,
  },
  { room: "galley", piece: "pipes", at: [GALLEY_X0 + 0.05, 0], yaw: 0 },
  { room: "galley", piece: "caged-bulb", at: [-87.0, 0], yaw: 0 },
];

// --- Start inside ---------------------------------------------------------------------

/** The camera picker's rooms, in the order the buttons show. */
const entries: RoomEntry[] = [
  {
    id: "pilothouse",
    label: "Pilothouse",
    icon: "stateroom",
    room: "pilothouse",
    at: [98.2, 0],
    yaw: 0,
  },
  {
    id: "crew-mess",
    label: "Crew mess",
    icon: "atrium",
    room: "mess",
    at: [-72.2, 0],
    yaw: Math.PI,
  },
  {
    id: "crew-cabin",
    label: "Crew cabin",
    icon: "bunk",
    room: "fh-cabin-p",
    at: [93.6, 2.0],
    yaw: 0,
  },
];

export const FITZGERALD_INTERIOR: InteriorMap = {
  ship: "fitzgerald",
  rooms,
  seams,
  links,
  shutDoors: [],
  furniture,
  entries,
};
