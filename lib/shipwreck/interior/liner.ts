import { deckZAt } from "../places";
import type { ShipSpec } from "../ships/types";
import {
  areaById,
  insideBlocker,
  pointInPolygon,
  type Seam,
  type V2,
  type WalkMap,
} from "../walk/types";
import {
  cabin,
  chamferReflex,
  corridor,
  doorway,
  flight,
  PIECE_FOOTPRINT,
  type RoomShape,
} from "./kit";
import type {
  CeilingCap,
  Furniture,
  InteriorLink,
  Room,
  RoomLook,
  ShutDoor,
} from "./types";

/**
 * The liner templates: the rooms every passenger ship of her era shares,
 * parameterised by the ship's spec and where they stand, so a new ship's
 * rooms are mostly calls (see README.md "Adding a ship's rooms"). They were
 * the Titanic's own code (1.15) before they were extracted; she is built on
 * them and her data is unchanged (`__tests__/titanicFixture.test.ts`).
 *
 * Every builder works on a `RoomBuilder` (the add / door / info pattern),
 * adds its rooms and doorways in a fixed order and puts the room's info
 * (kind, deck, zone, look, ceiling) out with it, so a ship file only adds
 * its dressing (furniture, shut doors, deck doors, entries).
 */

/** What a room is besides its shape: the rest of a `Room`. */
export type RoomInfo = Omit<Room, "id" | "outline" | "axis" | "ramp">;

/** Painted steel treads and enamel walls under caged bulbs (a service stair). */
export const TREADS_LOOK: RoomLook = {
  finish: "enamel",
  floor: "steel",
  lamp: "caged-bulb",
};
/** A first-class lift car: oak and carpet under a ceiling light. */
export const LIFT_LOOK: RoomLook = {
  finish: "oak",
  floor: "carpet",
  lamp: "ceiling",
};

/** A deck's name as the key in a room id: "Boat" is "boat". */
const key = (deck: string) => deck.toLowerCase();

/** The shapes, doorways and info of the rooms of one ship being built. */
export interface RoomBuilder {
  readonly spec: ShipSpec;
  /** The doorways cut so far, in order. */
  readonly seams: readonly Seam[];
  /** How far the floor falls from deck `upper` to deck `lower` (m). */
  step(upper: string, lower: string): number;
  /** Half of `step`: a staircase half landing's drop. */
  half(upper: string, lower: string): number;
  /** Adds a room: its shape (as the kit builds it) and its info. */
  room(shape: RoomShape, info: RoomInfo): void;
  /** The room's shape as it is now (doorways cut in). */
  shape(id: string): RoomShape;
  /** A doorway between two rooms (cut into both, seam recorded). */
  door(a: string, b: string, at: V2, width: number): void;
  /** Every room, in the order added, with its reflex corners chamfered. */
  build(): Room[];
}

/** An empty builder for a ship's rooms. */
export function createRoomBuilder(spec: ShipSpec): RoomBuilder {
  const shapes = new Map<string, RoomShape>();
  const infos = new Map<string, RoomInfo>();
  const seams: Seam[] = [];
  const step = (upper: string, lower: string) =>
    deckZAt(upper, 0, spec) - deckZAt(lower, 0, spec);
  const shape = (id: string): RoomShape => {
    const s = shapes.get(id);
    if (!s) throw new Error(`no room ${id}`);
    return s;
  };
  return {
    spec,
    seams,
    step,
    half: (upper, lower) => step(upper, lower) / 2,
    room(s, info) {
      if (shapes.has(s.id)) throw new Error(`room ${s.id} twice`);
      shapes.set(s.id, s);
      infos.set(s.id, info);
    },
    shape,
    door(a, b, at, width) {
      const d = doorway(shape(a), shape(b), at, width);
      shapes.set(a, d.a);
      shapes.set(b, d.b);
      seams.push(d.seam);
    },
    build() {
      return [...shapes.values()].map((s) => {
        const info = infos.get(s.id);
        if (!info) throw new Error(`room ${s.id} has no info`);
        // No corner traps: chamfer reflex corners, except a seam's ends.
        const ends = seams
          .filter((m) => m.a === s.id || m.b === s.id)
          .flatMap((m) => [m.at[0], m.at[1]]);
        return {
          id: s.id,
          ...info,
          outline: info.noWalk ? s.outline : chamferReflex(s.outline, ends),
          ...(s.axis ? { axis: s.axis } : {}),
          ...(s.ramp ? { ramp: s.ramp } : {}),
        };
      });
    },
  };
}

// --- The grand staircase -------------------------------------------------------

/** One deck of a grand staircase: its foyer round the well, and how it looks. */
export interface StaircaseDeck {
  /** A name in spec.decks. */
  deck: string;
  /** The foyer: x from `x0` to the well's forward wall, y ±halfY. */
  foyer: { x0: number; halfY: number };
  /** The foyer's ceiling, and that of the flights down from it (m). */
  ceilingM: number;
  look: RoomLook;
  /**
   * The ceiling over the half landing and twin flights below (m); default
   * `ceilingM`. (A dome's flights reach up as high as the dome.)
   */
  landingCeilingM?: number;
  /** Its wall dressing (default: none beyond the newels and lamps). */
  dressing?: StaircaseDeckDressing;
}

/** Where a foyer's wall lamps and shut doors stand (all x or y in m). */
export interface StaircaseDeckDressing {
  /** Wall lamps on the side walls (x), mirrored to both sides. */
  sideSconceX: readonly number[];
  /** Wall lamps on the forward wall at y ± this (clear of a lift door). */
  fwdSconceY?: number;
  /** Shut doors in the foyer's walls (not on the top deck's). */
  doors?: {
    /** On the after wall, at these y (signed). */
    aftY: readonly number[];
    /** On both side walls, at these x. */
    sideX: readonly number[];
  };
}

/**
 * What a grand staircase is dressed with, from its own geometry: newels
 * and cherub lamps at the flights' feet, the dome over the top flight, the
 * clock on the second flight's half landing, the rope across the last
 * walked flight, sconces and shut doors. The ship adds these to its
 * furniture and shut doors, in the staircase's place.
 */
export interface StaircaseDressing {
  furniture: Furniture[];
  shutDoors: ShutDoor[];
  /** The lift core's top on each walked deck, roofed at its foyer's ceiling. */
  ceilingCaps: CeilingCap[];
}

export interface GrandStaircaseParams {
  /** Room ids start with this: "gs" is `gs-boat`, `gs-flight-boat-a`. */
  prefix: string;
  /** The rooms' zone (default: the prefix). */
  zone?: string;
  /** The well's after edge (the broad flights' heads) and forward wall (x). */
  aftX: number;
  fwdX: number;
  /** The half landings' after edge (x). */
  turnX: number;
  /** The well's half width (y ±) and the broad flight's half width. */
  wellHalfY: number;
  broadHalfY: number;
  /** The walked decks, top to bottom. */
  decks: readonly StaircaseDeck[];
  /**
   * A flight and landing on from the last walked deck down to this one,
   * drawn behind a rope (`noWalk`, no doorway leads in).
   */
  roped?: { deck: string };
  /**
   * A lift core in the well's forward end (1.22, the Lusitania: her flights
   * wrapped round two lifts): the well's last `depthM` is solid, so every
   * landing stops short of `fwdX` by it and the flights climb round the
   * lifts' shaft. Each walked deck gets a lobby (`<prefix>-lobby-<deck>`:
   * `lobbyM` deep, as wide as its foyer) just forward of `fwdX`, open to
   * both arms of the foyer, where the lifts' doors face. The ship adds the
   * cars (`liftPair`) in the core, `[fwdX - depthM, fwdX]` in x.
   */
  core?: { depthM: number; lobbyM: number };
}

/**
 * A grand staircase round a well: a U-shaped foyer on each walked deck,
 * open on its aft side to the flights; each deck down, one broad flight
 * forward to a half landing, then twin flights back aft to the next foyer.
 * Adds the rooms, then the doorways, for every walked pair of decks (and
 * the roped flight below the last, if any). Ids: `<prefix>-<deck>` for a
 * foyer, `<prefix>-flight-<upper>-<lower>` (and `-landing`, `-port`,
 * `-starboard`) for a flight.
 */
export function grandStaircase(
  b: RoomBuilder,
  p: GrandStaircaseParams
): StaircaseDressing {
  const zone = p.zone ?? p.prefix;
  /** The landings' forward wall: the well's, or the lift core's face. */
  const landingFwd = p.core ? p.fwdX - p.core.depthM : p.fwdX;
  const twinY = (p.broadHalfY + p.wellHalfY) / 2;
  const twinWidth = p.wellHalfY - p.broadHalfY;

  const foyer = (id: string, x0: number, halfY: number): RoomShape => ({
    id,
    outline: [
      [x0, -halfY],
      [p.fwdX, -halfY],
      [p.fwdX, -p.wellHalfY],
      [p.aftX, -p.wellHalfY],
      [p.aftX, p.wellHalfY],
      [p.fwdX, p.wellHalfY],
      [p.fwdX, halfY],
      [x0, halfY],
    ],
  });

  for (const d of p.decks)
    b.room(foyer(`${p.prefix}-${key(d.deck)}`, d.foyer.x0, d.foyer.halfY), {
      kind: "foyer",
      deck: d.deck,
      ceilingM: d.ceilingM,
      zone,
      look: d.look,
    });

  if (p.core)
    for (const d of p.decks)
      b.room(
        cabin(
          `${p.prefix}-lobby-${key(d.deck)}`,
          [p.fwdX, -d.foyer.halfY],
          [p.fwdX + p.core.lobbyM, d.foyer.halfY]
        ),
        {
          kind: "foyer",
          deck: d.deck,
          ceilingM: d.ceilingM,
          zone,
          look: d.look,
        }
      );

  /** One deck down the well: the broad flight, its half landing, the twins. */
  const stairs = (up: StaircaseDeck, lower: string): string => {
    const prefix = `${p.prefix}-flight-${key(up.deck)}-${key(lower)}`;
    const half = b.half(up.deck, lower);
    const landingCeiling = up.landingCeilingM ?? up.ceilingM;
    const lowerInfo = {
      kind: "flight",
      deck: lower,
      raiseM: half,
      ceilingM: landingCeiling,
      zone,
      look: up.look,
    } as const;
    b.room(flight(prefix, [p.aftX, 0], [p.turnX, 0], 2 * p.broadHalfY, half), {
      kind: "flight",
      deck: up.deck,
      ceilingM: up.ceilingM,
      zone,
      look: up.look,
    });
    b.room(
      cabin(
        `${prefix}-landing`,
        [p.turnX, -p.wellHalfY],
        [landingFwd, p.wellHalfY]
      ),
      {
        ...lowerInfo,
        kind: "landing",
      }
    );
    b.room(
      flight(
        `${prefix}-port`,
        [p.turnX, twinY],
        [p.aftX, twinY],
        twinWidth,
        half
      ),
      lowerInfo
    );
    b.room(
      flight(
        `${prefix}-starboard`,
        [p.turnX, -twinY],
        [p.aftX, -twinY],
        twinWidth,
        half
      ),
      lowerInfo
    );
    return prefix;
  };

  const walked: [upper: string, prefix: string, lower: string][] = [];
  for (let i = 0; i + 1 < p.decks.length; i += 1) {
    const lower = p.decks[i + 1].deck;
    walked.push([
      `${p.prefix}-${key(p.decks[i].deck)}`,
      stairs(p.decks[i], lower),
      `${p.prefix}-${key(lower)}`,
    ]);
  }

  if (p.roped) {
    const last = p.decks[p.decks.length - 1];
    // Drawn behind the rope: the broad flight down and its landing.
    b.room(
      flight(
        `${p.prefix}-flight-${key(last.deck)}-${key(p.roped.deck)}`,
        [p.aftX, 0],
        [p.turnX, 0],
        2 * p.broadHalfY,
        b.step(last.deck, p.roped.deck) / 2
      ),
      {
        kind: "flight",
        deck: last.deck,
        ceilingM: last.ceilingM,
        zone,
        look: last.look,
        noWalk: true,
      }
    );
    b.room(
      {
        id: `${p.prefix}-${key(p.roped.deck)}`,
        // Its after edge is cut where the flight's foot meets it: only the
        // middle (the foot) is open; either side, under the twin flights
        // above, is a wall (one whole open edge left holes under them).
        outline: [
          [p.turnX, -p.wellHalfY],
          [landingFwd, -p.wellHalfY],
          [landingFwd, p.wellHalfY],
          [p.turnX, p.wellHalfY],
          [p.turnX, p.broadHalfY],
          [p.turnX, -p.broadHalfY],
        ],
      },
      {
        kind: "landing",
        deck: p.roped.deck,
        raiseM: b.half(last.deck, p.roped.deck),
        ceilingM: last.ceilingM,
        zone,
        look: last.look,
        noWalk: true,
      }
    );
  }

  if (p.core)
    for (const d of p.decks) {
      const arm = d.foyer.halfY - p.wellHalfY;
      for (const sign of [1, -1])
        b.door(
          `${p.prefix}-${key(d.deck)}`,
          `${p.prefix}-lobby-${key(d.deck)}`,
          [p.fwdX, sign * (p.wellHalfY + arm / 2)],
          arm
        );
    }

  for (const [upper, prefix, lower] of walked) {
    b.door(upper, prefix, [p.aftX, 0], 2 * p.broadHalfY);
    for (const [side, y] of [
      ["port", twinY],
      ["starboard", -twinY],
    ] as const) {
      b.door(`${prefix}-landing`, `${prefix}-${side}`, [p.turnX, y], twinWidth);
      b.door(lower, `${prefix}-${side}`, [p.aftX, y], twinWidth);
    }
    b.door(prefix, `${prefix}-landing`, [p.turnX, 0], 2 * p.broadHalfY);
  }
  return {
    ...staircaseDressing(p),
    ceilingCaps: p.core
      ? p.decks.map((d) => ({
          room: `${p.prefix}-${key(d.deck)}`,
          outline: [
            [landingFwd, -p.wellHalfY],
            [p.fwdX, -p.wellHalfY],
            [p.fwdX, p.wellHalfY],
            [landingFwd, p.wellHalfY],
          ] as V2[],
        }))
      : [],
  };
}

/** Metres to the centimetre: a sum like 33.4 + 0.05 stays 33.45. */
const round2 = (m: number) => Math.round(m * 100) / 100;
const Q = Math.PI / 2;
/** A door on a port wall faces starboard, and the other way round. */
const PORT_FACING = -Q;
const STBD_FACING = Q;

/**
 * The staircase's furniture and shut doors. The top deck is the entrance
 * under the dome (a newel pair at the flight's head); the last is where the
 * rope hangs; the decks between have a cherub lamp and a newel at the
 * well's corners.
 */
function staircaseDressing(
  p: GrandStaircaseParams
): Omit<StaircaseDressing, "ceilingCaps"> {
  const furniture: Furniture[] = [];
  const shutDoors: ShutDoor[] = [];
  const d = p.decks;
  const id = (i: number) => `${p.prefix}-${key(d[i].deck)}`;
  const flightId = (i: number) =>
    `${p.prefix}-flight-${key(d[i].deck)}-${key(d[i + 1].deck)}`;
  const last = d.length - 1;
  const cornerY = p.wellHalfY + 0.2;
  const lampAt = (room: string, y: number) =>
    furniture.push({
      room,
      piece: "cherub-lamp",
      at: [p.aftX - 0.2, y],
      yaw: 0,
    });
  const newelAt = (room: string, y: number) =>
    furniture.push({ room, piece: "newel", at: [p.aftX - 0.2, y], yaw: 0 });

  const landingFwd = p.core ? p.fwdX - p.core.depthM : p.fwdX;
  furniture.push({
    room: flightId(0),
    piece: "dome",
    at: [(p.aftX + (p.core ? landingFwd : p.fwdX)) / 2, 0],
    yaw: 0,
  });
  if (d.length > 2)
    furniture.push({
      room: `${flightId(1)}-landing`,
      piece: "clock-panel",
      at: [landingFwd - 0.1, 0],
      yaw: Math.PI,
    });
  lampAt(id(last), cornerY);
  newelAt(id(last), -cornerY);
  if (p.roped)
    furniture.push({
      room: id(last),
      piece: "rope",
      at: [p.aftX - 0.05, 0],
      yaw: 0,
    });
  for (let i = 1; i <= last; i += 1)
    for (const y of [2, -2])
      furniture.push({
        room: id(i),
        piece: "sconce",
        at: [round2(d[i].foyer.x0 + 0.1), y],
        yaw: 0,
      });
  for (let i = 1; i < last; i += 1) {
    lampAt(id(i), cornerY);
    newelAt(id(i), -cornerY);
  }
  for (const y of [p.broadHalfY + 0.2, -(p.broadHalfY + 0.2)])
    newelAt(id(0), y);
  // Side walls (between the shut doors).
  d.forEach((deck, i) => {
    const halfY = deck.foyer.halfY;
    for (const x of deck.dressing?.sideSconceX ?? [])
      furniture.push(
        { room: id(i), piece: "sconce", at: [x, halfY - 0.05], yaw: -Q },
        { room: id(i), piece: "sconce", at: [x, -halfY + 0.05], yaw: Q }
      );
  });
  for (let i = 1; i <= last; i += 1) {
    const y = d[i].dressing?.fwdSconceY;
    if (y === undefined) continue;
    for (const sy of [y, -y])
      furniture.push({
        room: id(i),
        piece: "sconce",
        at: [p.fwdX - 0.05, sy],
        yaw: Math.PI,
      });
  }
  for (const y of [2.4, -2.4])
    furniture.push({
      room: id(0),
      piece: "sconce",
      at: [round2(d[0].foyer.x0 + 0.05), y],
      yaw: 0,
    });

  for (let i = 1; i <= last; i += 1) {
    const doors = d[i].dressing?.doors;
    if (!doors) continue;
    const { x0, halfY } = d[i].foyer;
    for (const y of doors.aftY)
      shutDoors.push({ room: id(i), at: [x0, y], facing: 0, style: "oak" });
    for (const x of doors.sideX)
      shutDoors.push(
        { room: id(i), at: [x, halfY], facing: PORT_FACING, style: "oak" },
        { room: id(i), at: [x, -halfY], facing: STBD_FACING, style: "oak" }
      );
  }
  return { furniture, shutDoors };
}

// --- A corridor with cabins off one side -----------------------------------------

export interface CabinCorridorParams {
  id: string;
  /** The corridor's axis runs along the ship, from `from` to `to`. */
  from: V2;
  to: V2;
  width: number;
  info: RoomInfo;
  /**
   * A room whose wall the corridor's `from` end opens onto: a doorway the
   * corridor's width, there.
   */
  joinFrom?: string;
  /** The side the cabins are on, and how deep they are (m). */
  side: "port" | "starboard";
  depthM: number;
  doorWidth: number;
  /** The cabins, x0 to x1 along the corridor's wall, each with its info. */
  cabins: readonly { id: string; x0: number; x1: number; info: RoomInfo }[];
}

/**
 * A corridor, its end doorway into `joinFrom`, and a row of cabins off one
 * side, each with a doorway at the middle of its wall on the corridor.
 */
export function cabinCorridor(b: RoomBuilder, p: CabinCorridorParams): void {
  const [fx, fy] = p.from;
  b.room(corridor(p.id, p.from, p.to, p.width), p.info);
  if (p.joinFrom) b.door(p.joinFrom, p.id, [fx, fy], p.width);
  const sign = p.side === "port" ? 1 : -1;
  const wallY = fy + sign * (p.width / 2);
  const outerY = wallY + sign * p.depthM;
  for (const c of p.cabins) {
    const [y0, y1] = sign > 0 ? [wallY, outerY] : [outerY, wallY];
    b.room(cabin(c.id, [c.x0, y0], [c.x1, y1]), c.info);
    b.door(p.id, c.id, [(c.x0 + c.x1) / 2, wallY], p.doorWidth);
  }
}

// --- The lift --------------------------------------------------------------------

export interface LiftPairParams {
  /** The link's id. */
  linkId: string;
  /** The car's plan, the same at both stops, and where you stand in it. */
  car: { min: V2; max: V2 };
  at: V2;
  /**
   * The upper stop's room: opens onto `landing` (an existing room) by a
   * doorway `doorWidth` wide on the car's `at` line (the landing's wall).
   */
  upper: { id: string; deck: string; zone: string };
  landing: { room: string; doorAt: V2; doorWidth: number };
  /** The lower stop's room (its doorway is the ship's own to cut). */
  lower: { id: string; deck: string; zone: string };
  ceilingM?: number;
  widthM?: number;
}

/**
 * A lift as two box rooms (the car at its top and bottom stop) and the
 * `lift` link that joins them. The upper car is doored onto its landing;
 * the lower one's doorway is left to the ship. Returns the link.
 */
export function liftPair(b: RoomBuilder, p: LiftPairParams): InteriorLink {
  const ceilingM = p.ceilingM ?? 2.3;
  for (const end of [p.upper, p.lower])
    b.room(cabin(end.id, p.car.min, p.car.max), {
      kind: "lift",
      deck: end.deck,
      ceilingM,
      zone: end.zone,
      look: LIFT_LOOK,
    });
  b.door(p.landing.room, p.upper.id, p.landing.doorAt, p.landing.doorWidth);
  return {
    id: p.linkId,
    kind: "lift",
    from: { area: p.upper.id, at: p.at },
    to: { area: p.lower.id, at: p.at },
    widthM: p.widthM ?? 1.0,
  };
}

// --- The service stair tower ------------------------------------------------------

export interface StairTowerParams {
  /** Ids: `<prefix>-stairs-<deck>`, `<prefix>-flight-<upper><lower>`. */
  prefix: string;
  /** Top to bottom: the landings' decks (three: two flights). */
  decks: readonly [string, string, string];
  /** The landings and flights' x: the top ends, the turn, the far wall. */
  topX: number;
  turnX: number;
  fwdX: number;
  /** The tower's y range, the upper flight's y and the lower flight's y. */
  y0: number;
  y1: number;
  upperY: number;
  lowerY: number;
  flightWidth: number;
  /** The middle landing's depth (x, back from `turnX`). */
  middleDepthM: number;
  ceilingM: { landing: number; upperFlight: number; lowerFlight: number };
  look?: RoomLook;
}

/**
 * A switchback service stair down three decks: a landing, a flight down
 * (aft), a middle landing, a flight back (forward) and a bottom landing,
 * the flights side by side. Doorways join each to the next. Returns the top
 * and bottom landings' ids (where a deck door and a passage open).
 */
export function stairTower(
  b: RoomBuilder,
  p: StairTowerParams
): { top: string; bottom: string } {
  const [top, mid, low] = p.decks;
  const zone = `${p.prefix}-stairs`;
  const look = p.look ?? TREADS_LOOK;
  const landing = (id: string, deck: string, x0: number, x1: number) =>
    b.room(cabin(id, [x0, p.y0], [x1, p.y1]), {
      kind: "landing",
      deck,
      ceilingM: p.ceilingM.landing,
      zone,
      look,
    });
  const topId = `${p.prefix}-stairs-${key(top)}`;
  const midId = `${p.prefix}-stairs-${key(mid)}`;
  const lowId = `${p.prefix}-stairs-${key(low)}`;
  const upperId = `${p.prefix}-flight-${key(top)}${key(mid)}`;
  const lowerId = `${p.prefix}-flight-${key(mid)}${key(low)}`;
  landing(topId, top, p.topX, p.fwdX);
  b.room(
    flight(
      upperId,
      [p.topX, p.upperY],
      [p.turnX, p.upperY],
      p.flightWidth,
      b.step(top, mid)
    ),
    {
      kind: "flight",
      deck: top,
      ceilingM: p.ceilingM.upperFlight,
      zone,
      look,
    }
  );
  landing(midId, mid, p.turnX - p.middleDepthM, p.turnX);
  b.room(
    flight(
      lowerId,
      [p.turnX, p.lowerY],
      [p.topX, p.lowerY],
      p.flightWidth,
      b.step(mid, low)
    ),
    {
      kind: "flight",
      deck: mid,
      ceilingM: p.ceilingM.lowerFlight,
      zone,
      look,
    }
  );
  landing(lowId, low, p.topX, p.fwdX);
  const w = p.flightWidth;
  b.door(topId, upperId, [p.topX, p.upperY], w);
  b.door(upperId, midId, [p.turnX, p.upperY], w);
  b.door(midId, lowerId, [p.turnX, p.lowerY], w);
  b.door(lowerId, lowId, [p.topX, p.lowerY], w);
  return { top: topId, bottom: lowId };
}

// --- A hospital ward ---------------------------------------------------------------

export interface WardParams {
  id: string;
  /** The room's box (m): long along x. */
  min: V2;
  max: V2;
  deck: string;
  zone: string;
  /** Default 2.3 m. */
  ceilingM?: number;
  /** The wall with the portholes (an outboard one). */
  portholes: "port" | "starboard";
  /** Beds along each long wall: heads to the wall, evenly spaced. */
  bedsPerSide: number;
  /** Clear wall at each end before the first bed (m); default 0.8. */
  endMarginM?: number;
  /**
   * Stretches of x kept free of beds (m): the doorways' mouths, a cross
   * aisle. A bed whose box touches one is left out, on both rows, or only
   * on the row along the `side` wall ("min": the one at the box's min y).
   */
  gaps?: readonly (readonly [x0: number, x1: number, side?: "min" | "max"])[];
}

/** What a `ward` makes: add the shape with its info, then the furniture. */
export interface WardPieces {
  shape: RoomShape;
  info: RoomInfo;
  furniture: Furniture[];
}

/** The narrowest aisle between the two rows of bed ends (m). */
export const WARD_MIN_AISLE_M = 1.2;
/** The least space between neighbouring beds (m). */
const WARD_MIN_BED_GAP_M = 0.3;

/**
 * A long room with rows of `single-bed`s down both long walls (heads to
 * the wall, feet toward a clear aisle), evenly spaced, under a caged bulb
 * every second bed, with a porthole over each bed's head on `portholes`'
 * wall. Enamel walls, lino, caged bulbs. The room is as wide as the beds'
 * ends and the aisle: throws when the box is too narrow for a 1.2 m aisle
 * or the beds would be closer than 0.3 m.
 */
export function ward(p: WardParams): WardPieces {
  const bed = PIECE_FOOTPRINT["single-bed"];
  if (!bed) throw new Error("ward: no single-bed footprint");
  if (!Number.isInteger(p.bedsPerSide) || p.bedsPerSide < 1)
    throw new Error(
      `ward ${p.id}: bedsPerSide must be a whole number, 1 or more (got ${p.bedsPerSide})`
    );
  const shape = cabin(p.id, p.min, p.max);
  const width = p.max[1] - p.min[1];
  const length = p.max[0] - p.min[0];
  const aisle = width - 2 * bed.lx;
  if (aisle < WARD_MIN_AISLE_M - 1e-9)
    throw new Error(
      `ward ${p.id}: ${width.toFixed(2)} m wide leaves a ${aisle.toFixed(2)} m aisle (needs ${WARD_MIN_AISLE_M} m)`
    );
  const margin = p.endMarginM ?? 0.8;
  const pitch = (length - 2 * margin) / p.bedsPerSide;
  if (pitch - bed.ly < WARD_MIN_BED_GAP_M - 1e-9)
    throw new Error(
      `ward ${p.id}: ${p.bedsPerSide} beds in ${length.toFixed(2)} m leave ${(pitch - bed.ly).toFixed(2)} m between them`
    );
  const half = Math.PI / 2;
  const allXs = Array.from(
    { length: p.bedsPerSide },
    (_, i) => p.min[0] + margin + pitch * (i + 0.5)
  );
  /** The bed x's of the row along one long wall, less the gaps on it. */
  const rowXs = (side: "min" | "max") =>
    allXs.filter(
      (x) =>
        !(p.gaps ?? []).some(
          ([a, c, only]) =>
            (only === undefined || only === side) &&
            x + bed.ly / 2 > a &&
            x - bed.ly / 2 < c
        )
    );
  const furniture: Furniture[] = [];
  // Heads to each long wall, the foot's yaw pointing into the room.
  for (const [side, wallY, yaw] of [
    ["min", p.min[1] + bed.lx / 2, half],
    ["max", p.max[1] - bed.lx / 2, -half],
  ] as const)
    for (const x of rowXs(side))
      furniture.push({
        room: p.id,
        piece: "single-bed",
        at: [x, wallY],
        yaw,
        blocks: true,
      });
  const [portSide, portY, portYaw] =
    p.portholes === "port"
      ? (["max", p.max[1] - 0.05, -half] as const)
      : (["min", p.min[1] + 0.05, half] as const);
  for (const x of rowXs(portSide))
    furniture.push({
      room: p.id,
      piece: "porthole",
      at: [x, portY],
      yaw: portYaw,
    });
  const midY = (p.min[1] + p.max[1]) / 2;
  for (let i = 0; i < p.bedsPerSide; i += 2) {
    const a = p.min[0] + margin + pitch * (i + 0.5);
    const c = p.min[0] + margin + pitch * (i + 1.5);
    furniture.push({
      room: p.id,
      piece: "caged-bulb",
      at: [i + 1 < p.bedsPerSide ? (a + c) / 2 : a, midY],
      yaw: 0,
    });
  }
  return {
    shape,
    info: {
      kind: "cabin",
      deck: p.deck,
      ceilingM: p.ceilingM ?? 2.3,
      zone: p.zone,
      look: {
        finish: "enamel",
        floor: "lino",
        lamp: "caged-bulb",
        portholes: p.portholes,
      },
    },
    furniture,
  };
}

// --- A domed saloon with a gallery round its well ------------------------------------

export interface DomedSaloonParams {
  /** Room ids start with this: `<prefix>-floor-port`, `<prefix>-gallery-aft`. */
  prefix: string;
  /** The rooms' zone (they are drawn, and railed, together). */
  zone: string;
  /** The saloon's deck, and the deck of the gallery over it (a name each). */
  floorDeck: string;
  galleryDeck: string;
  /** The saloon's box: x from `x0` to `x1`, y ±halfY. */
  x0: number;
  x1: number;
  halfY: number;
  /**
   * The open well in the middle: the gallery goes round it, the dome over.
   * Make it the dome piece's size (6.4 m along x by 6 m across): the scene
   * draws no ceiling over a room inside the dome's plan, so a bigger well
   * hides the dome behind its own ceiling.
   */
  well: { x0: number; x1: number; halfY: number };
  /**
   * The stair from the gallery to the floor: a flight forward along the
   * well's port wall from the after gallery, `widthM` wide and `lengthM`
   * long (the floor round its foot is cut back to let it down).
   */
  stair: { widthM: number; lengthM: number };
  /** The gallery's ceiling over its floor; the well rises to the same one. */
  ceilingM: number;
  floorLook: RoomLook;
  galleryLook: RoomLook;
  /** The well's floor (its lamp is the dome's). */
  wellLook: RoomLook;
}

/** What `domedSaloon` makes: the dome, hung over the well's middle. */
export interface DomedSaloonDressing {
  furniture: Furniture[];
}

/** The saloon's gallery strips and floor strips round the well, as boxes. */
function saloonStrips(p: DomedSaloonParams) {
  const { x0, x1, halfY: hy, well: w } = p;
  return [
    ["port", [x0, w.halfY], [x1, hy]],
    ["starboard", [x0, -hy], [x1, -w.halfY]],
    ["aft", [x0, -w.halfY], [w.x0, w.halfY]],
    ["fwd", [w.x1, -w.halfY], [x1, w.halfY]],
  ] as const;
}

/**
 * A two-storey saloon, white and gold: a floor on `floorDeck` and, a deck
 * up, an open gallery round a central well under a dome (the Lusitania's
 * first class dining saloon). Each storey is four boxes round the well
 * (port and starboard strips, after and forward strips), open plan to one
 * another at every corner, and the floor's fifth room is the well itself,
 * its floor cut back round the stair's foot. The stair is one flight from
 * the after gallery forward along the well's port wall to the floor. Ids:
 * `<prefix>-floor-<part>`, `<prefix>-gallery-<part>` (`port`, `starboard`,
 * `aft`, `fwd`), `<prefix>-well`, `<prefix>-stair`. The caller joins the
 * saloon to its surroundings (a doorway on its after wall, the lobbies)
 * and dresses it; the template adds only its dome.
 */
export function domedSaloon(
  b: RoomBuilder,
  p: DomedSaloonParams
): DomedSaloonDressing {
  const { well: w, stair: s } = p;
  if (s.lengthM >= w.x1 - w.x0 || s.widthM >= w.halfY)
    throw new Error(`domedSaloon ${p.prefix}: the stair does not fit the well`);
  const storey = b.step(p.galleryDeck, p.floorDeck);
  const stairY = w.halfY - s.widthM / 2;
  const footX = w.x0 + s.lengthM;

  for (const [part, min, max] of saloonStrips(p)) {
    b.room(cabin(`${p.prefix}-floor-${part}`, min, max), {
      kind: "atrium",
      deck: p.floorDeck,
      ceilingM: storey - 0.3,
      zone: p.zone,
      look: p.floorLook,
    });
    b.room(cabin(`${p.prefix}-gallery-${part}`, min, max), {
      kind: "gallery",
      deck: p.galleryDeck,
      ceilingM: p.ceilingM,
      zone: p.zone,
      look: p.galleryLook,
    });
  }
  // The well's floor: the whole well less the stair's footprint.
  b.room(
    {
      id: `${p.prefix}-well`,
      outline: [
        [w.x0, -w.halfY],
        [w.x1, -w.halfY],
        [w.x1, w.halfY],
        [footX, w.halfY],
        [footX, w.halfY - s.widthM],
        [w.x0, w.halfY - s.widthM],
      ],
    },
    {
      kind: "atrium",
      deck: p.floorDeck,
      ceilingM: storey + p.ceilingM,
      zone: p.zone,
      look: p.wellLook,
    }
  );
  b.room(
    flight(
      `${p.prefix}-stair`,
      [w.x0, stairY],
      [footX, stairY],
      s.widthM,
      storey
    ),
    {
      kind: "flight",
      deck: p.galleryDeck,
      ceilingM: p.ceilingM,
      zone: p.zone,
      look: p.galleryLook,
    }
  );

  // Each storey's corners: the strips open onto one another.
  for (const level of ["floor", "gallery"]) {
    const id = (part: string) => `${p.prefix}-${level}-${part}`;
    for (const side of [1, -1]) {
      const y = side * w.halfY;
      const name = side > 0 ? "port" : "starboard";
      b.door(id("aft"), id(name), [(p.x0 + w.x0) / 2, y], w.x0 - p.x0);
      b.door(id("fwd"), id(name), [(w.x1 + p.x1) / 2, y], p.x1 - w.x1);
    }
  }
  // The floor's well, open to every side of it but the stair's.
  const wellId = `${p.prefix}-well`;
  const floor = (part: string) => `${p.prefix}-floor-${part}`;
  b.door(wellId, floor("aft"), [w.x0, -s.widthM / 2], 2 * w.halfY - s.widthM);
  b.door(wellId, floor("fwd"), [w.x1, 0], 2 * w.halfY);
  b.door(
    wellId,
    floor("starboard"),
    [(w.x0 + w.x1) / 2, -w.halfY],
    w.x1 - w.x0
  );
  b.door(wellId, floor("port"), [(footX + w.x1) / 2, w.halfY], w.x1 - footX);
  // The stair: its head on the after gallery, its foot on the well's floor.
  const stairId = `${p.prefix}-stair`;
  b.door(`${p.prefix}-gallery-aft`, stairId, [w.x0, stairY], s.widthM);
  b.door(stairId, wellId, [footX, stairY], s.widthM);

  return {
    furniture: [
      {
        room: wellId,
        piece: "dome",
        at: [(w.x0 + w.x1) / 2, 0],
        yaw: 0,
      },
    ],
  };
}

// --- A table with its chairs -----------------------------------------------------------

/** Where a table's chairs are from its middle (m). */
const CHAIR_OFFSET_M = 0.8;

/**
 * A square table (blocking) with a chair on each of `sides`: "w", "e", "s"
 * or "n" of it (all four by default), each facing it. The chairs do not
 * block.
 */
export function tableSet(
  room: string,
  at: V2,
  sides: readonly ("w" | "e" | "s" | "n")[] = ["w", "e", "s", "n"],
  /** A working ship's: a plain scrubbed table, no cloth or flowers. */
  opts: { plain?: boolean } = {}
): Furniture[] {
  const [x, y] = at;
  const chairs = {
    w: { at: [x - CHAIR_OFFSET_M, y], yaw: 0 },
    e: { at: [x + CHAIR_OFFSET_M, y], yaw: Math.PI },
    s: { at: [x, y - CHAIR_OFFSET_M], yaw: Math.PI / 2 },
    n: { at: [x, y + CHAIR_OFFSET_M], yaw: -Math.PI / 2 },
  } as const;
  return [
    {
      room,
      piece: opts.plain ? "plain-table" : "table",
      at,
      yaw: 0,
      blocks: true,
    },
    ...sides.map((s): Furniture => ({
      room,
      piece: "chair",
      at: chairs[s].at as V2,
      yaw: chairs[s].yaw,
    })),
  ];
}

/**
 * A row of square windows along one wall (1.26): `count` windows `stepM`
 * apart, the first at `from` (the wall's foot, a little inside it), the
 * row running by `dir` (a unit step along the wall), each facing `yaw`
 * (into the room).
 */
export function windowRow(
  room: string,
  from: V2,
  dir: V2,
  stepM: number,
  count: number,
  yaw: number
): Furniture[] {
  return Array.from({ length: count }, (_, i): Furniture => ({
    room,
    piece: "window",
    at: [from[0] + dir[0] * stepM * i, from[1] + dir[1] * stepM * i],
    yaw,
  }));
}

// --- Doors into a deck house -------------------------------------------------------------

/** How far off the house face a deck door's outside end stands (m). */
const HOUSE_DOOR_OUTSIDE_M = 0.45;
/** How clear of every blocker a deck door's outside end must stand (m). */
const HOUSE_DOOR_CLEAR_M = 0.3;

/**
 * The house's face (|y|) at `x`: the widest box blocker of `area` there that
 * straddles the centre line (a house; davit feet, winches and the like
 * stand to one side and are ignored).
 */
export function houseFaceY(deck: WalkMap, area: string, x: number): number {
  let face = 0;
  for (const bl of deck.blockers)
    if (
      bl.kind === "box" &&
      bl.area === area &&
      bl.min[0] <= x &&
      x <= bl.max[0] &&
      bl.min[1] < 0 &&
      bl.max[1] > 0
    )
      face = Math.max(face, bl.max[1], -bl.min[1]);
  if (face === 0) throw new Error(`houseFaceY: no house on ${area} at x ${x}`);
  return face;
}

export interface HouseDoorsParams {
  /** Ids `<prefix>-port` and `<prefix>-starboard`. */
  prefix: string;
  /** The open-deck area outside, and the room inside (y ±`insideY`, at `x`). */
  area: string;
  room: string;
  x: number;
  insideY: number;
  /** The deck map: the house's face is read off its blockers at `x`. */
  deck: WalkMap;
  widthM?: number;
}

/**
 * A pair of deck doors (port and starboard) from a promenade into a room in
 * the deck house, at `x`: the outside end 0.45 m off the house's face, the
 * inside end in the room.
 */
export function houseDoors(p: HouseDoorsParams): InteriorLink[] {
  const face = houseFaceY(p.deck, p.area, p.x);
  const area = areaById(p.deck, p.area);
  if (!area) throw new Error(`houseDoors: no area ${p.area}`);
  const sides = [
    ["port", 1],
    ["starboard", -1],
  ] as const;
  return sides.map(([name, sign]) => {
    const outside: V2 = [p.x, sign * (face + HOUSE_DOOR_OUTSIDE_M)];
    // The outside end must be somewhere the walker can stand.
    if (
      !pointInPolygon(outside, area.outline) ||
      insideBlocker(p.deck, p.area, outside, HOUSE_DOOR_CLEAR_M)
    )
      throw new Error(
        `houseDoors ${p.prefix}-${name}: outside end (${outside[0]}, ${outside[1].toFixed(2)}) is off ${p.area} or against a blocker`
      );
    return {
      id: `${p.prefix}-${name}`,
      kind: "door" as const,
      from: { area: p.area, at: outside },
      to: { area: p.room, at: [p.x, sign * p.insideY] as V2 },
      widthM: p.widthM ?? 1.2,
    };
  });
}
