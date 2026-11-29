import { titanic } from "../ships/titanic";
import type { V2 } from "../walk/types";
import { cabin, corridor } from "./kit";
import {
  cabinCorridor,
  createRoomBuilder,
  grandStaircase,
  liftPair,
  stairTower,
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
 * The Titanic's rooms (1.15), from her general arrangement, roughly right
 * and invented where the plans are thin (the spec's table and rulings:
 * docs/superpowers/specs/2026-11-27-shipwreck-titanic-interiors-design.md).
 * Built on the liner templates (`liner.ts`); checked by
 * __tests__/titanicMap.test.ts and the shared check (`validate.ts`).
 *
 * - **The forward Grand Staircase** inside the boat deck's staircase house
 *   (x 33.2–41.6, y ±5: the open-deck blocker in walk/titanicDecks.ts),
 *   the well x 35–41.4, y ±3 the same on every deck. Each deck down: one
 *   broad flight (3 m) down forward to a half landing, then twin flights
 *   (1.5 m) port and starboard back aft to the next foyer. Boat → A → B is
 *   walked; the B → C flight and its landing (`gs-c`) are drawn behind a
 *   rope. The foyers are U-shaped round the well, open on their aft side
 *   (x 35) to the flights. Doors in the house's port and starboard sides
 *   at x 35.5.
 * - **B deck**: a 1.4 m corridor aft from the B foyer on the starboard side
 *   (x 31 → 14) with three suites outboard, modelled on the parlour
 *   suites, not a copy.
 * - **The first-class lift** just forward of the well, starboard (x
 *   41.4–43.4): its car on B deck (`lift-b`) opens off the B foyer; on E
 *   deck (`lift-e`) a short cross passage (`e-lobby`) runs to port into
 *   Scotland Road.
 * - **Scotland Road**: E deck, port, y 3.0–5.6, from x 70 aft to bulkhead J.
 * - **Third class**: a door in the forward well's after wall (x 76.2,
 *   port) onto a C deck landing, a steep flight down aft to a D deck
 *   landing, another down forward to an E deck landing, off which are the
 *   four-berth cabin (x 72–76, y 5.6–8.6) and a short passage aft into
 *   Scotland Road's forward end. The flights stand side by side, so the
 *   lower one has nothing over it.
 *
 * Every floor is a deck's height plus the sheer (`deckZAt`); a flight falls
 * exactly the deck step it spans (half of it for a staircase half), so
 * seams are level.
 */

const spec = titanic;
const b = createRoomBuilder(spec);

/** Bulkhead J: Scotland Road's after end (boiler room 2's after bulkhead). */
const BULKHEAD_J = spec.compartments.find((c) => c.id === "br2")!.fromX;

// --- Looks ---------------------------------------------------------------------

const OAK = { finish: "oak", floor: "lino", lamp: "sconce" } as const;
const OAK_CARPET = { finish: "oak", floor: "carpet", lamp: "sconce" } as const;
const STEEL = { finish: "steel", floor: "lino", lamp: "caged-bulb" } as const;
const ENAMEL = { finish: "enamel", floor: "lino", lamp: "caged-bulb" } as const;
/**
 * The Boat deck entrance's ceiling (m over its floor), under the dome: the
 * half landing and the twin flights below it reach up to the same height.
 */
const TOP_CEILING_M = 4.2;

// --- The rooms and doorways ----------------------------------------------------

// The Grand Staircase.
const GS_AFT = 35.0; // the well's after edge: the broad flights' heads
const GS_TURN = 39.0; // the half landings' after edge
const GS_FWD = 41.4; // the well's and the foyers' forward wall
grandStaircase(b, {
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
    },
    {
      deck: "A",
      foyer: { x0: 31.0, halfY: 7.0 },
      ceilingM: 2.8,
      look: OAK,
      landingCeilingM: 2.6,
    },
    {
      deck: "B",
      foyer: { x0: 31.0, halfY: 8.0 },
      ceilingM: 2.5,
      look: OAK,
    },
  ],
  // Drawn behind the rope: the broad flight down from B and its landing.
  roped: { deck: "C" },
});

// B deck: the corridor and the suites; the lift car.
const B_CORRIDOR_Y = -5.3;
const SUITES: readonly [id: string, x0: number, x1: number][] = [
  ["suite-1", 26.0, 30.8],
  ["suite-2", 21.0, 25.8],
  ["suite-3", 16.0, 20.8],
];
const suiteInfo = (look: RoomLook): RoomInfo => ({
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
  cabins: SUITES.map(([id, x0, x1]) => ({
    id,
    x0,
    x1,
    info: suiteInfo(
      id === "suite-2"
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

// The first-class lift: B deck's car off the foyer, E deck's off the lobby.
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

// E deck: the lift's cross passage and Scotland Road.
const SR_Y0 = 3.0;
const SR_Y1 = 5.6;
const SR_FWD = 70.0;
b.room(
  corridor("e-lobby", [LIFT_AT[0], LIFT_MAX[1]], [LIFT_AT[0], SR_Y0], 1.4),
  {
    kind: "passage",
    deck: "E",
    ceilingM: 2.3,
    zone: "e-deck",
    look: STEEL,
  }
);
b.room(
  corridor(
    "scotland-road",
    [SR_FWD, (SR_Y0 + SR_Y1) / 2],
    [BULKHEAD_J, (SR_Y0 + SR_Y1) / 2],
    SR_Y1 - SR_Y0
  ),
  {
    kind: "corridor",
    deck: "E",
    ceilingM: 2.4,
    zone: "e-deck",
    look: STEEL,
  }
);
b.door("lift-e", "e-lobby", [LIFT_AT[0], LIFT_MAX[1]], 1.4);
b.door("e-lobby", "scotland-road", [LIFT_AT[0], SR_Y0], 1.4);

// Third class: C landing, flight, D landing, flight, E landing, passage,
// cabin. The upper flight (y 4.2–5.6) goes down aft, the lower (y 2.8–4.2)
// back forward.
const T_FWD = 76.0; // just inside the forward well's after wall (76.2)
const T_TOP = 74.4; // the flights' forward ends
const T_TURN = 69.9; // their after ends (the D landing's forward wall)
const T_UPPER_Y = 4.9;
const T_LOWER_Y = 3.5;
stairTower(b, {
  prefix: "third",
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
b.room(
  corridor("third-passage", [T_TOP, T_UPPER_Y], [SR_FWD, T_UPPER_Y], 1.4),
  {
    kind: "passage",
    deck: "E",
    ceilingM: 2.3,
    zone: "e-deck",
    look: ENAMEL,
  }
);
b.room(cabin("third-cabin", [72.0, 5.6], [76.0, 8.6]), {
  kind: "cabin",
  deck: "E",
  ceilingM: 2.3,
  zone: "e-deck",
  look: { ...ENAMEL, portholes: "port" },
});
b.door("third-stairs-e", "third-passage", [T_TOP, T_UPPER_Y], 1.4);
b.door("third-passage", "scotland-road", [SR_FWD, T_UPPER_Y], 1.4);
b.door("third-stairs-e", "third-cabin", [75.2, 5.6], 1.2);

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
    id: "third-class-door",
    kind: "door",
    from: { area: "forward-well", at: [76.65, T_UPPER_Y] },
    to: { area: "third-stairs-c", at: [75.6, T_UPPER_Y] },
    widthM: 1.2,
  },
  liftLink,
];

// --- Shut doors ---------------------------------------------------------------

const PORT_FACING = -Math.PI / 2; // a door on a port wall faces starboard
const STBD_FACING = Math.PI / 2;
const shutDoors: ShutDoor[] = [];
// Scotland Road: steel doors both sides every 4 m, clear of the lobby.
for (let x = 66; x >= -14; x -= 4) {
  if (Math.abs(x - LIFT_AT[0]) < 1.6) continue;
  shutDoors.push(
    {
      room: "scotland-road",
      at: [x, SR_Y1],
      facing: PORT_FACING,
      style: "steel",
    },
    {
      room: "scotland-road",
      at: [x, SR_Y0],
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
// Each suite's door through to the next room (aft wall), and another
// third-class cabin off the passage.
for (const [room, x0] of [
  ["suite-1", 26.0],
  ["suite-2", 21.0],
  ["suite-3", 16.0],
] as const)
  shutDoors.push({
    room,
    at: [x0, -7.0],
    facing: 0,
    style: room === "suite-2" ? "white" : "oak",
  });
shutDoors.push({
  room: "third-passage",
  at: [71.0, 5.6],
  facing: PORT_FACING,
  style: "white",
});
// The foyers' after and side walls.
for (const [room, halfY, aft] of [
  ["gs-a", 7.0, [4.5, -4.5]],
  ["gs-b", 8.0, [3.5, -1.5]],
] as const) {
  for (const y of aft)
    shutDoors.push({ room, at: [31.0, y], facing: 0, style: "oak" });
  for (const x of [33.5, 38.5])
    shutDoors.push(
      { room, at: [x, halfY], facing: PORT_FACING, style: "oak" },
      { room, at: [x, -halfY], facing: STBD_FACING, style: "oak" }
    );
}

// --- Furniture ------------------------------------------------------------------

const Q = Math.PI / 2;
const furniture: Furniture[] = [
  // The Grand Staircase: the dome over the well's middle, the clock on
  // the A → B half landing, the cherub lamp and newels at the flights'
  // feet, sconces round the foyers' walls.
  {
    room: "gs-flight-boat-a",
    piece: "dome",
    at: [(GS_AFT + GS_FWD) / 2, 0],
    yaw: 0,
  },
  {
    room: "gs-flight-a-b-landing",
    piece: "clock-panel",
    at: [41.3, 0],
    yaw: Math.PI,
  },
  { room: "gs-b", piece: "cherub-lamp", at: [34.8, 3.2], yaw: 0 },
  { room: "gs-b", piece: "newel", at: [34.8, -3.2], yaw: 0 },
  { room: "gs-b", piece: "rope", at: [34.95, 0], yaw: 0 },
  ...(["gs-a", "gs-b"] as const).flatMap((room) =>
    [2, -2].map((y): Furniture => ({
      room,
      piece: "sconce",
      at: [31.1, y],
      yaw: 0,
    }))
  ),
  { room: "gs-a", piece: "cherub-lamp", at: [34.8, 3.2], yaw: 0 },
  { room: "gs-a", piece: "newel", at: [34.8, -3.2], yaw: 0 },
  { room: "gs-boat", piece: "newel", at: [34.8, 1.7], yaw: 0 },
  { room: "gs-boat", piece: "newel", at: [34.8, -1.7], yaw: 0 },
  // Side walls (between the shut doors) and the forward walls (clear of
  // the B foyer's lift doorway).
  ...(
    [
      ["gs-boat", 4.8, [36.5, 39.5]],
      ["gs-a", 7.0, [36.0]],
      ["gs-b", 8.0, [36.0]],
    ] as const
  ).flatMap(([room, halfY, xs]) =>
    xs.flatMap((x): Furniture[] => [
      { room, piece: "sconce", at: [x, halfY - 0.05], yaw: -Q },
      { room, piece: "sconce", at: [x, -halfY + 0.05], yaw: Q },
    ])
  ),
  ...(["gs-a", "gs-b"] as const).flatMap((room) =>
    [6.2, -6.2].map((y): Furniture => ({
      room,
      piece: "sconce",
      at: [GS_FWD - 0.05, y],
      yaw: Math.PI,
    }))
  ),
  ...[2.4, -2.4].map((y): Furniture => ({
    room: "gs-boat",
    piece: "sconce",
    at: [33.45, y],
    yaw: 0,
  })),
  // The B deck corridor's lamps, between the shut doors.
  ...[27, 23, 19, 15].map((x): Furniture => ({
    room: "b-corridor",
    piece: "sconce",
    at: [x, B_CORRIDOR_Y + 0.65],
    yaw: -Q,
  })),
  // Suite 1: a brass bed and a wardrobe.
  { room: "suite-1", piece: "bed", at: [30.05, -10.0], yaw: Q, blocks: true },
  {
    room: "suite-1",
    piece: "wardrobe",
    at: [26.3, -9.0],
    yaw: 0,
    blocks: true,
  },
  { room: "suite-1", piece: "chair", at: [27.2, -10.3], yaw: Q },
  // Suite 2: twin beds and a washstand.
  {
    room: "suite-2",
    piece: "single-bed",
    at: [21.475, -10.0],
    yaw: Q,
    blocks: true,
  },
  {
    room: "suite-2",
    piece: "single-bed",
    at: [25.325, -10.0],
    yaw: Q,
    blocks: true,
  },
  {
    room: "suite-2",
    piece: "washstand",
    at: [23.4, -10.75],
    yaw: Q,
    blocks: true,
  },
  // Suite 3: a sitting room.
  { room: "suite-3", piece: "sofa", at: [18.4, -10.6], yaw: Q, blocks: true },
  { room: "suite-3", piece: "table", at: [18.4, -8.9], yaw: 0, blocks: true },
  { room: "suite-3", piece: "chair", at: [17.3, -8.9], yaw: 0 },
  { room: "suite-3", piece: "chair", at: [19.5, -8.9], yaw: Math.PI },
  ...SUITES.flatMap(([room, x0, x1]): Furniture[] => [
    { room, piece: "porthole", at: [x0 + 1.2, -10.95], yaw: Q },
    { room, piece: "porthole", at: [x1 - 1.2, -10.95], yaw: Q },
    // Beside the door (not in it), and over the middle of the outboard wall.
    { room, piece: "sconce", at: [x0 + 0.9, -6.05], yaw: -Q },
    { room, piece: "sconce", at: [(x0 + x1) / 2, -10.95], yaw: Q },
  ]),
  // The third-class cabin: two pairs of bunks, a washbasin, a porthole.
  {
    room: "third-cabin",
    piece: "bunk",
    at: [72.4, 7.65],
    yaw: Q,
    blocks: true,
  },
  {
    room: "third-cabin",
    piece: "bunk",
    at: [73.75, 8.2],
    yaw: 0,
    blocks: true,
  },
  {
    room: "third-cabin",
    piece: "washbasin",
    at: [73.65, 5.825],
    yaw: Q,
    blocks: true,
  },
  { room: "third-cabin", piece: "porthole", at: [75.3, 8.55], yaw: -Q },
  { room: "third-cabin", piece: "caged-bulb", at: [74.0, 7.1], yaw: 0 },
  // Working lamps and pipes.
  ...(["third-stairs-c", "third-stairs-d", "third-stairs-e"] as const).map(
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
  // Scotland Road: a caged bulb every 8 m; along the port wall, high up,
  // runs of pipes end to end from its forward end; fire buckets on the
  // starboard wall and hose reels on the port wall, between the doors.
  ...Array.from({ length: 11 }, (_, i): Furniture => ({
    room: "scotland-road",
    piece: "caged-bulb",
    at: [66 - i * 8, 4.3],
    yaw: 0,
  })),
  ...Array.from({ length: 11 }, (_, i) => SR_FWD - 4 - i * 8)
    .filter((x) => x - 4 >= BULKHEAD_J)
    .map((x): Furniture => ({
      room: "scotland-road",
      piece: "pipes",
      at: [x, SR_Y1 - 0.05],
      yaw: -Q,
    })),
  ...[60, 36, 12, -8].map((x): Furniture => ({
    room: "scotland-road",
    piece: "fire-buckets",
    at: [x, SR_Y0 + 0.05],
    yaw: Q,
  })),
  ...[48, 24, 0].map((x): Furniture => ({
    room: "scotland-road",
    piece: "hose-reel",
    at: [x, SR_Y1 - 0.05],
    yaw: -Q,
  })),
];

// --- Start inside (1.16) ------------------------------------------------------

/**
 * The camera picker's rooms, in the order the buttons show: each spot is
 * on a level floor, clear of the furniture, facing what is worth seeing.
 */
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
  // Suite 1, just inside its door, the brass bed and the portholes ahead.
  {
    id: "suite",
    label: "Suite",
    icon: "bed",
    room: "suite-1",
    at: [27.6, -6.9],
    yaw: -0.9,
  },
  // The four-berth cabin, just inside its door, facing the bunks.
  {
    id: "third-class-cabin",
    label: "Third class cabin",
    icon: "bunk",
    room: "third-cabin",
    at: [75.0, 6.3],
    yaw: 2.6,
  },
  // Scotland Road's forward end (dry at the start of the night), looking
  // aft down its length.
  {
    id: "scotland-road",
    label: "Scotland Road",
    icon: "corridor",
    room: "scotland-road",
    at: [SR_FWD - 4, (SR_Y0 + SR_Y1) / 2],
    yaw: Math.PI,
  },
];

export const TITANIC_INTERIOR: InteriorMap = {
  ship: "titanic",
  rooms,
  seams,
  links,
  shutDoors,
  furniture,
  entries,
};
